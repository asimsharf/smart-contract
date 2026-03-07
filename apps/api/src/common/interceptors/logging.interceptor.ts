/**
 * ChainLaunch API — Request Logging Interceptor
 * Structured logging for incoming requests.
 */

import {
  Injectable,
  NestInterceptor,
  ExecutionContext,
  CallHandler,
} from '@nestjs/common';
import { Observable } from 'rxjs';
import { tap } from 'rxjs/operators';
import { Request } from 'express';
import { Logger } from '@nestjs/common';

@Injectable()
export class LoggingInterceptor implements NestInterceptor {
  private readonly logger = new Logger('HTTP');

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const ctx = context.switchToHttp();
    const request = ctx.getRequest<Request>();
    const { method, url, ip } = request;
    const requestId =
      (request.headers['x-request-id'] as string) ?? `req-${Date.now()}`;

    const now = Date.now();

    return next.handle().pipe(
      tap({
        next: () => {
          const response = ctx.getResponse();
          const duration = Date.now() - now;
          this.logger.log(
            JSON.stringify({
              requestId,
              method,
              url,
              statusCode: response.statusCode,
              duration: `${duration}ms`,
              ip,
            }),
          );
        },
        error: () => {
          const duration = Date.now() - now;
          this.logger.warn(
            JSON.stringify({
              requestId,
              method,
              url,
              duration: `${duration}ms`,
              ip,
              status: 'error',
            }),
          );
        },
      }),
    );
  }
}
