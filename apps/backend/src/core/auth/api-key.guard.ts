import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { Request } from 'express';
import { keyMatches } from './key-matches';
import { IS_PUBLIC_KEY } from './public.decorator';

/**
 * Production readiness — single-user app, no accounts: every request must
 * carry the shared `API_KEY` in `X-API-Key`. Registered globally
 * (`APP_GUARD`), so new endpoints are protected by default; `@Public()`
 * opts one out (only the health check). A valid `X-Admin-Key` is accepted
 * too (Story 13-01), so the admin web app can reuse the app's endpoints.
 *
 * With no key configured the check is skipped — that's development and the
 * e2e suite. Production can't start without one (see validation.schema.ts).
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);
  private readonly apiKey: string;
  private readonly adminKey: string;

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('app.apiKey') ?? '';
    this.adminKey = config.get<string>('app.adminApiKey') ?? '';
    if (!this.apiKey) {
      this.logger.warn('API_KEY is not set — requests are NOT authenticated (fine for local development only).');
    }
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.apiKey) return true;

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const req = context.switchToHttp().getRequest<Request>();
    const appKeyOk = keyMatches(req.header('x-api-key') ?? '', this.apiKey);
    const adminKeyOk = !!this.adminKey && keyMatches(req.header('x-admin-key') ?? '', this.adminKey);
    if (!appKeyOk && !adminKeyOk) {
      throw new UnauthorizedException('Missing or invalid API key');
    }
    return true;
  }
}
