import { BadRequestException, Injectable } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import type { Repository } from 'typeorm';
import { Asset, WatchlistItem } from '../../database/entities';
import { assetLookupKey, parseCanonicalAssetId, type CanonicalAssetInput } from '../assets/asset-identity';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- AssetsService is constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AssetsService, type AssetResponse } from '../assets/assets.service';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- see AssetsService note above.
import { PricesService } from '../prices/prices.service';
import type { NormalizedPriceQuote } from '../prices/price-providers';

export interface WatchlistEntry {
  id: string;
  addedAt: Date;
  asset: AssetResponse;
  price: NormalizedPriceQuote | null;
}

@Injectable()
export class WatchlistService {
  constructor(
    @InjectRepository(WatchlistItem) private readonly items: Repository<WatchlistItem>,
    @InjectRepository(Asset) private readonly assetsRepo: Repository<Asset>,
    private readonly assetsService: AssetsService,
    private readonly prices: PricesService,
  ) {}

  async list(userId: string): Promise<readonly WatchlistEntry[]> {
    const rows = await this.items.find({
      where: { userId },
      relations: ['asset'],
      order: { createdAt: 'DESC' },
    });
    return Promise.all(rows.map((row) => this.toEntry(row)));
  }

  async add(userId: string, assetId: string): Promise<WatchlistEntry> {
    const asset = await this.assetsService.resolveAsset(assetId);
    let row = await this.items.findOne({ where: { userId, assetId: asset.id } });
    if (!row) row = await this.items.save(this.items.create({ userId, assetId: asset.id }));
    row.asset = asset;
    return this.toEntry(row);
  }

  async remove(userId: string, assetId: string): Promise<void> {
    const input = this.parse(assetId);
    const asset = await this.assetsRepo.findOne({ where: assetLookupKey(input) as never });
    if (!asset) return;
    await this.items.delete({ userId, assetId: asset.id });
  }

  private async toEntry(row: WatchlistItem): Promise<WatchlistEntry> {
    const asset = await this.assetsService.describe(row.asset);
    const price = await this.prices.get(asset.assetId).catch(() => null);
    return { id: row.id, addedAt: row.createdAt, asset, price };
  }

  private parse(assetId: string): CanonicalAssetInput {
    try {
      return parseCanonicalAssetId(assetId);
    } catch {
      throw new BadRequestException('Invalid canonical asset identity');
    }
  }
}
