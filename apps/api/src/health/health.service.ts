/**
 * ChainLaunch API — Health Service
 * Checks DB, Redis, RPC, queue connectivity.
 */

import { Injectable, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import Redis from 'ioredis';
import { ethers } from 'ethers';

export interface HealthCheckResult {
  database: 'ok' | 'error';
  redis: 'ok' | 'error';
  rpc: 'ok' | 'error' | 'skipped';
  timestamp: string;
}

@Injectable()
export class HealthService implements OnModuleDestroy {
  private redis: Redis | null = null;

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
  ) {}

  private getRedis(): Redis {
    if (!this.redis) {
      const url = this.config.get<string>('redis.url', 'redis://localhost:6379');
      this.redis = new Redis(url, { maxRetriesPerRequest: 1 });
    }
    return this.redis;
  }

  async checkDatabase(): Promise<'ok' | 'error'> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
      return 'ok';
    } catch {
      return 'error';
    }
  }

  async checkRedis(): Promise<'ok' | 'error'> {
    try {
      const client = this.getRedis();
      await client.ping();
      return 'ok';
    } catch {
      return 'error';
    }
  }

  async checkRpc(): Promise<'ok' | 'error' | 'skipped'> {
    const rpcUrl = this.config.get<string>('blockchain.rpcUrl') ?? this.config.get<string>('RPC_URL');
    if (!rpcUrl) return 'skipped';
    try {
      const provider = new ethers.JsonRpcProvider(rpcUrl);
      await provider.getBlockNumber();
      return 'ok';
    } catch {
      return 'error';
    }
  }

  async getReadiness(): Promise<HealthCheckResult> {
    const [database, redis, rpc] = await Promise.all([
      this.checkDatabase(),
      this.checkRedis(),
      this.checkRpc(),
    ]);
    return {
      database,
      redis,
      rpc,
      timestamp: new Date().toISOString(),
    };
  }

  async onModuleDestroy() {
    if (this.redis) {
      await this.redis.quit();
      this.redis = null;
    }
  }
}
