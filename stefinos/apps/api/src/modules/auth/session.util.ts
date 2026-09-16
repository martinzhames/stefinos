import { UnauthorizedException } from '@nestjs/common';
import type { Request } from 'express';
import type { AuthService, AuthSession } from './auth.service';
import { AUTH_CSRF_COOKIE, AUTH_SESSION_COOKIE } from './auth.service';

export async function requireSession(auth: AuthService, request: Request): Promise<AuthSession> {
  const token = request.cookies?.[AUTH_SESSION_COOKIE] ?? null;
  const session = token ? await auth.getSessionByToken(token) : null;
  if (!session) throw new UnauthorizedException('Session is invalid or revoked');
  return session;
}

export function requireCsrf(request: Request, header: string | undefined): void {
  const cookie = request.cookies?.[AUTH_CSRF_COOKIE];
  if (!cookie || !header || cookie !== header)
    throw new UnauthorizedException('CSRF validation failed');
}
