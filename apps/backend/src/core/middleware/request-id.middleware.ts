import { Injectable, NestMiddleware } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';

export interface RequestWithId extends Request {
  id: string;
}

/**
 * Generates (or propagates) a request ID for log correlation — see
 * docs/standards/backend.md's Logging section and api.md's `requestId` field.
 */
@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const requestId = (req.headers['x-request-id'] as string | undefined) || randomUUID();
    (req as RequestWithId).id = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  }
}
