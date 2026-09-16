import { Body, Controller, Delete, Get, Headers, Param, Patch, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { IsBoolean, IsIn, IsOptional, IsString, Matches, MaxLength } from 'class-validator';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AuthService } from '../auth/auth.service';
import { requireCsrf, requireSession } from '../auth/session.util';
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

  @Post() async create(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Body() body: CreateAlertRuleDto,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    return this.alerts.create(session.userId, body.type, body.assetId, body.threshold);
  }

  @Patch(':id') async update(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Param('id') id: string,
    @Body() body: UpdateAlertRuleDto,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    return this.alerts.update(session.userId, id, body);
  }

  @Delete(':id') async remove(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Param('id') id: string,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    await this.alerts.remove(session.userId, id);
    return { ok: true };
  }
}
