import { Body, Controller, Delete, Get, Headers, Param, Post, Req } from '@nestjs/common';
import type { Request } from 'express';
import { IsString, MaxLength } from 'class-validator';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- constructor-injected; a type-only import erases the decorator metadata Nest needs to resolve it.
import { AuthService } from '../auth/auth.service';
import { requireCsrf, requireSession } from '../auth/session.util';
// eslint-disable-next-line @typescript-eslint/consistent-type-imports -- see AuthService note above.
import { WatchlistService } from './watchlist.service';

class AddWatchlistItemDto {
  @IsString() @MaxLength(256) assetId!: string;
}

@Controller({ path: 'watchlist', version: '1' })
export class WatchlistController {
  constructor(
    private readonly watchlist: WatchlistService,
    private readonly auth: AuthService,
  ) {}

  @Get() async list(@Req() request: Request) {
    const session = await requireSession(this.auth, request);
    return this.watchlist.list(session.userId);
  }

  @Post() async add(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Body() body: AddWatchlistItemDto,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    return this.watchlist.add(session.userId, body.assetId);
  }

  @Delete(':assetId') async remove(
    @Req() request: Request,
    @Headers('x-csrf-token') csrfToken: string | undefined,
    @Param('assetId') assetId: string,
  ) {
    requireCsrf(request, csrfToken);
    const session = await requireSession(this.auth, request);
    await this.watchlist.remove(session.userId, decodeURIComponent(assetId));
    return { ok: true };
  }
}
