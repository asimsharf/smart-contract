/**
 * ChainLaunch API — Redis Cache Service
 * Centralized caching with TTL and invalidation.
 */

import { Injectable, Logger, OnModuleDestroy } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import Redis from 'ioredis';

const CACHE_TTL = 60; // seconds
const PROJECT_LIST_TTL = 30;
const PROJECT_DETAIL_TTL = 60;
const PROJECT_STATS_TTL = 30;

@Injectable()
export class CacheService implements OnModuleDestroy {
  private readonly logger = new Logger(CacheService.name);
  private readonly client: Redis;
  private readonly enabled: boolean;

  constructor(private readonly config: ConfigService) {
    const redisUrl = this.config.get<string>('redis.url', 'redis://localhost:6379');
    this.enabled = this.config.get<boolean>('cache.enabled', true);
    this.client = new Redis(redisUrl, { maxRetriesPerRequest: 3 });
  }

  async onModuleDestroy() {
    await this.client.quit();
  }

  private key(prefix: string, ...parts: string[]): string {
    return `chainlaunch:${prefix}:${parts.join(':')}`;
  }

  async get<T>(key: string): Promise<T | null> {
    if (!this.enabled) return null;
    try {
      const raw = await this.client.get(key);
      return raw ? (JSON.parse(raw) as T) : null;
    } catch (err) {
      this.logger.warn(`Cache get error: ${key}`, err);
      return null;
    }
  }

  async set(key: string, value: unknown, ttlSeconds = CACHE_TTL): Promise<void> {
    if (!this.enabled) return;
    try {
      await this.client.setex(key, ttlSeconds, JSON.stringify(value));
    } catch (err) {
      this.logger.warn(`Cache set error: ${key}`, err);
    }
  }

  async del(key: string): Promise<void> {
    if (!this.enabled) return;
    try {
      await this.client.del(key);
    } catch (err) {
      this.logger.warn(`Cache del error: ${key}`, err);
    }
  }

  async delPattern(pattern: string): Promise<void> {
    if (!this.enabled) return;
    try {
      const keys = await this.client.keys(pattern);
      if (keys.length > 0) {
        await this.client.del(...keys);
      }
    } catch (err) {
      this.logger.warn(`Cache delPattern error: ${pattern}`, err);
    }
  }

  projectListKey(page: number, limit: number, status?: string, search?: string): string {
    return this.key('projects:list', String(page), String(limit), status ?? '', search ?? '');
  }

  projectDetailKey(idOrSlug: string): string {
    return this.key('projects:detail', idOrSlug);
  }

  projectStatsKey(projectId: string): string {
    return this.key('projects:stats', projectId);
  }

  async getProjectList(page: number, limit: number, status?: string, search?: string) {
    return this.get<{ data: unknown[]; meta: unknown }>(
      this.projectListKey(page, limit, status, search),
    );
  }

  async setProjectList(
    page: number,
    limit: number,
    data: { data: unknown[]; meta: unknown },
    status?: string,
    search?: string,
  ) {
    await this.set(
      this.projectListKey(page, limit, status, search),
      data,
      PROJECT_LIST_TTL,
    );
  }

  async getProjectDetail(idOrSlug: string) {
    return this.get<unknown>(this.projectDetailKey(idOrSlug));
  }

  async setProjectDetail(idOrSlug: string, project: unknown) {
    await this.set(this.projectDetailKey(idOrSlug), project, PROJECT_DETAIL_TTL);
  }

  async getProjectStats(projectId: string) {
    return this.get<{ totalRaised: string; contributorCount: number }>(
      this.projectStatsKey(projectId),
    );
  }

  async setProjectStats(projectId: string, stats: { totalRaised: string; contributorCount: number }) {
    await this.set(this.projectStatsKey(projectId), stats, PROJECT_STATS_TTL);
  }

  async invalidateProject(projectId: string, slug?: string): Promise<void> {
    await this.delPattern('chainlaunch:projects:*');
  }
}
