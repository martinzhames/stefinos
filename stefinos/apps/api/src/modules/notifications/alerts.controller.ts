import { Controller, Get, Req } from '@nestjs/common';
import type { Request } from 'express';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AuthService } from '../auth/auth.service';
import { requireSession } from '../auth/session.util';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- see AuthService note above.
import { AlertsService } from './alerts.service';

const DECIMAL_PATTERN = /^(?:0|[1-9]\d*)(?:\.\d+)?$/;

class CreateAlertRuleDto {
  @IsIn(['price_above', 'price_below']) type!: 'price_above' | 'price_below';
  @IsString() @MaxLength(256) assetId!: string;
  @Matches(DECIMAL_PATTERN) threshold!: string;
}

class UpdateAlertRuleDto {
  @IsOptional() @IsBoolean() enabled?: boolean;
  @IsOptional() @Matches(DECIMAL_PATTERN) threshold?: string;
}

@Controller({ path: 'alerts', version: '1' })
export class AlertsController {
  constructor(
    private readonly alerts: AlertsService,
    private readonly auth: AuthService,
  ) {}

  @Get() async list(@Req() request: Request) {
    const session = await requireSession(this.auth, request);
    return this.alerts.list(session.userId);
  }
}
