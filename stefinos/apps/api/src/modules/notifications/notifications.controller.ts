import { Controller, Get, Headers, Param, Post, Query, Req } from '@nestjs/common';
import type { Request } from 'express';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AuthService } from '../auth/auth.service';
import { requireCsrf, requireSession } from '../auth/session.util';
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

  @Post('read-all') async markAllRead(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    await this.notifications.markAllRead(session.userId);
    return { ok: true };
  }

  @Post(':id/read') async markRead(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Param('id') id: string,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    await this.notifications.markRead(session.userId, id);
    return { ok: true };
  }
}
