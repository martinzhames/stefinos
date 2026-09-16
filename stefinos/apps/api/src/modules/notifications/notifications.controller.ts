import { Controller, Get, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AuthService } from '../auth/auth.service';
import { requireSession } from '../auth/session.util';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- see AuthService note above.
import { NotificationsService } from './notifications.service';

@Controller({ path: 'notifications', version: '1' })
export class NotificationsController {
  constructor(
    private readonly notifications: NotificationsService,
    private readonly auth: AuthService,
  ) {}

  @Get() async list(@Req() request: Request, @Query('limit') limit?: string) {
    const session = await requireSession(this.auth, request);
    return this.notifications.list(session.userId, limit ? Number(limit) : undefined);
  }
}
