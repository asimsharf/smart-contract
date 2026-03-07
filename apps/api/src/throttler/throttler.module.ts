/**
 * ChainLaunch API — Rate Limiting Module
 * Redis-backed throttling for production.
 */

import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ThrottlerModule, ThrottlerGuard } from '@nestjs/throttler';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerStorageRedisService } from '@nest-lab/throttler-storage-redis';

@Module({
  imports: [
    ThrottlerModule.forRootAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const redisUrl = config.get<string>('redis.url', 'redis://localhost:6379');
        const defaultLimit = config.get<number>('rateLimit.limit', 100);
        const defaultTtl = config.get<number>('rateLimit.ttl', 60);

        return {
          throttlers: [
            {
              name: 'default',
              ttl: defaultTtl * 1000,
              limit: defaultLimit,
            },
            {
              name: 'auth',
              ttl: 60 * 1000,
              limit: 10,
            },
          ],
          storage: new ThrottlerStorageRedisService(redisUrl),
        };
      },
    }),
  ],
  providers: [
    {
      provide: APP_GUARD,
      useClass: ThrottlerGuard,
    },
  ],
  exports: [ThrottlerModule],
})
export class AppThrottlerModule {}
