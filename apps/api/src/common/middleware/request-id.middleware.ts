/**
 * ChainLaunch API — Request ID Middleware
 * Adds X-Request-Id header for request tracing.
 */

import { Injectable, NestMiddleware } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { randomUUID } from 'crypto';

declare global {
  namespace Express {
    interface Request {
      id?: string;
    }
  }
}

@Injectable()
export class RequestIdMiddleware implements NestMiddleware {
  use(req: Request, res: Response, next: NextFunction): void {
    const id =
      (req.headers['x-request-id'] as string) || randomUUID();
    req.id = id;
    res.setHeader('X-Request-Id', id);
    next();
  }
}
