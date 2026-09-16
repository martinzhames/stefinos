import { BadRequestException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { AlertRule, Notification } from '../../database/entities';
import { canonicalAssetId } from '../assets/asset-identity';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AssetsService } from '../assets/assets.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- see AssetsService note above.
import { PricesService } from '../prices/prices.service';
import {
  ALERT_CONDITION_TYPES,
  evaluateAlert,
  type AlertConditionType,
  type AlertConditions,
} from './alert-evaluation';

const DECIMAL_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

export interface AlertRuleResponse {
  id: string;
  type: AlertConditionType;
  assetId: string;
  threshold: string;
  enabled: boolean;
  status: 'active' | 'triggered' | 'paused';
  currentPrice: string | null;
  lastPrice: string | null;
  triggeredAt: string | null;
  createdAt: Date;
}

@Injectable()
export class AlertsService {
  constructor(
    @InjectRepository(AlertRule) private readonly rules: Repository<AlertRule>,
    @InjectRepository(Notification) private readonly notifications: Repository<Notification>,
    private readonly assets: AssetsService,
    private readonly prices: PricesService,
  ) {}

  async list(userId: string): Promise<readonly AlertRuleResponse[]> {
    const rows = await this.rules.find({ where: { userId }, order: { createdAt: 'DESC' } });
    return Promise.all(rows.map((row) => this.evaluateAndRespond(row)));
  }

  async create(
    userId: string,
    type: string,
    assetId: string,
    threshold: string,
  ): Promise<AlertRuleResponse> {
    if (!ALERT_CONDITION_TYPES.includes(type as AlertConditionType))
      throw new BadRequestException('Unsupported alert type');
    if (!DECIMAL_PATTERN.test(threshold)) throw new BadRequestException('Invalid threshold');
    const asset = await this.assets.resolveAsset(assetId);
    const canonical = canonicalAssetId({
      network: asset.network as 'testnet' | 'mainnet',
      type: asset.assetType,
      assetCode: asset.assetCode ?? undefined,
      issuerAddress: asset.issuerAddress ?? undefined,
      contractAddress: asset.contractAddress ?? undefined,
    });
    const conditions: AlertConditions = { assetId: canonical, threshold, armed: true };
    const row = await this.rules.save(this.rules.create({ userId, type, conditions, enabled: true }));
    return this.evaluateAndRespond(row);
  }

  async update(
    userId: string,
    id: string,
    patch: { enabled?: boolean; threshold?: string },
  ): Promise<AlertRuleResponse> {
    const row = await this.rules.findOne({ where: { id, userId } });
    if (!row) throw new NotFoundException('Alert rule not found');
    const conditions = { ...(row.conditions as AlertConditions) };
    if (patch.threshold !== undefined) {
      if (!DECIMAL_PATTERN.test(patch.threshold)) throw new BadRequestException('Invalid threshold');
      conditions.threshold = patch.threshold;
      conditions.armed = true;
    }
    if (patch.enabled !== undefined) {
      row.enabled = patch.enabled;
      if (patch.enabled) conditions.armed = true;
    }
    row.conditions = conditions;
    const saved = await this.rules.save(row);
    return this.evaluateAndRespond(saved);
  }

  async remove(userId: string, id: string): Promise<void> {
    await this.rules.delete({ id, userId });
  }

  private async evaluateAndRespond(row: AlertRule): Promise<AlertRuleResponse> {
    let conditions = row.conditions as AlertConditions;
    const quote = row.enabled ? await this.prices.get(conditions.assetId).catch(() => null) : null;
    if (row.enabled && quote) {
      const evaluation = evaluateAlert(row.type as AlertConditionType, conditions, quote.price);
      if (evaluation.shouldNotify)
        await this.notifications.save(
          this.notifications.create({
            userId: row.userId,
            type: 'alert_triggered',
            title:
              row.type === 'price_above'
                ? `Price above ${conditions.threshold}`
                : `Price below ${conditions.threshold}`,
            body: `${conditions.assetId} reached ${quote.price} (threshold ${conditions.threshold}).`,
            readAt: null,
            metadata: { ruleId: row.id, assetId: conditions.assetId, price: quote.price },
          }),
        );
      if (evaluation.conditions !== conditions) {
        conditions = evaluation.conditions;
        row.conditions = conditions;
        await this.rules.save(row);
      }
    }
    return {
      id: row.id,
      type: row.type as AlertConditionType,
      assetId: conditions.assetId,
      threshold: conditions.threshold,
      enabled: row.enabled,
      status: !row.enabled ? 'paused' : conditions.armed === false ? 'triggered' : 'active',
      currentPrice: quote?.price ?? null,
      lastPrice: conditions.lastPrice ?? null,
      triggeredAt: conditions.triggeredAt ?? null,
      createdAt: row.createdAt,
    };
  }
}
