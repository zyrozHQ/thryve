import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Reflector } from '@nestjs/core';
import { timingSafeEqual } from 'crypto';
import { Request } from 'express';
import { IS_PUBLIC_KEY } from './public.decorator';

/**
 * Production readiness — single-user app, no accounts: every request must
 * carry the shared `API_KEY` in `X-API-Key`. Registered globally
 * (`APP_GUARD`), so new endpoints are protected by default; `@Public()`
 * opts one out (only the health check).
 *
 * With no key configured the check is skipped — that's development and the
 * e2e suite. Production can't start without one (see validation.schema.ts).
 */
@Injectable()
export class ApiKeyGuard implements CanActivate {
  private readonly logger = new Logger(ApiKeyGuard.name);
  private readonly apiKey: string;

  constructor(
    private readonly reflector: Reflector,
    config: ConfigService,
  ) {
    this.apiKey = config.get<string>('app.apiKey') ?? '';
    if (!this.apiKey) {
      this.logger.warn('API_KEY is not set — requests are NOT authenticated (fine for local development only).');
    }
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.apiKey) return true;

    const isPublic = this.reflector.getAllAndOverride<boolean>(IS_PUBLIC_KEY, [context.getHandler(), context.getClass()]);
    if (isPublic) return true;

    const provided = context.switchToHttp().getRequest<Request>().header('x-api-key') ?? '';
    if (!ApiKeyGuard.matches(provided, this.apiKey)) {
      throw new UnauthorizedException('Missing or invalid API key');
    }
    return true;
  }

  /** Constant-time compare, so response timing can't leak the key. */
  private static matches(provided: string, expected: string): boolean {
    const a = Buffer.from(provided);
    const b = Buffer.from(expected);
    return a.length === b.length && timingSafeEqual(a, b);
  }
}
