/**
 * ChainLaunch API — Indexer Scheduler
 * Adds repeatable poll + reconcile jobs on startup.
 */

import { Injectable, OnModuleInit, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { INDEXER_QUEUE, IndexerJobPayload } from './indexer.queue';

@Injectable()
export class IndexerSchedulerService implements OnModuleInit {
  private readonly logger = new Logger(IndexerSchedulerService.name);

  constructor(
    @InjectQueue(INDEXER_QUEUE) private readonly queue: Queue<IndexerJobPayload>,
    private readonly config: ConfigService,
  ) {}

  async onModuleInit() {
    const enabled = this.config.get<boolean>('indexer.enabled', true);
    if (!enabled) {
      this.logger.log('Indexer scheduler disabled (INDEXER_ENABLED=false)');
      return;
    }

    const pollIntervalMs = this.config.get<number>('indexer.pollIntervalMs', 30_000);

    try {
      await this.queue.add(
        'poll',
        { action: 'poll' },
        { repeat: { every: pollIntervalMs }, jobId: 'indexer-poll' },
      );
      await this.queue.add(
        'reconcile',
        { action: 'reconcile' },
        { repeat: { every: pollIntervalMs + 5000 }, jobId: 'indexer-reconcile' },
      );
      this.logger.log(`Indexer repeatable jobs scheduled (poll every ${pollIntervalMs}ms)`);
    } catch (err) {
      this.logger.warn('Failed to schedule indexer jobs', err);
    }
  }
}
