import { CanActivate, ExecutionContext, Injectable, Logger, UnauthorizedException } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { Request } from 'express';
import { keyMatches } from './key-matches';

/**
 * Story 13-01 — every `/admin/*` route needs the admin web app's own secret
 * (`ADMIN_API_KEY`) in `X-Admin-Key`. Applied with `@UseGuards()` on admin
 * controllers, after the global `ApiKeyGuard` (which also lets the admin key
 * through), so the iPhone app's `API_KEY` alone never reaches an admin route.
 *
 * With no admin key configured the check is skipped — development and the
 * e2e suite, same as `ApiKeyGuard`. Production can't start without one
 * (see validation.schema.ts).
 */
@Injectable()
export class AdminKeyGuard implements CanActivate {
  private readonly logger = new Logger(AdminKeyGuard.name);
  private readonly adminKey: string;

  constructor(config: ConfigService) {
    this.adminKey = config.get<string>('app.adminApiKey') ?? '';
    if (!this.adminKey) {
      this.logger.warn('ADMIN_API_KEY is not set — admin routes are NOT authenticated (fine for local development only).');
    }
  }

  canActivate(context: ExecutionContext): boolean {
    if (!this.adminKey) return true;

    const provided = context.switchToHttp().getRequest<Request>().header('x-admin-key') ?? '';
    if (!keyMatches(provided, this.adminKey)) {
      throw new UnauthorizedException('Missing or invalid admin key');
    }
    return true;
  }
}
