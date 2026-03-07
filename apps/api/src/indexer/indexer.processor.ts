/**
 * ChainLaunch API — Event Indexer Processor
 * BullMQ worker: poll events, reconcile transactions.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { IndexerService } from './indexer.service';
import { INDEXER_QUEUE, IndexerJobPayload } from './indexer.queue';

@Processor(INDEXER_QUEUE, { concurrency: 1 })
export class IndexerProcessor extends WorkerHost {
  private readonly logger = new Logger(IndexerProcessor.name);

  constructor(private readonly indexerService: IndexerService) {
    super();
  }

  async process(job: Job<IndexerJobPayload>): Promise<void> {
    const { action, chainId, saleAddress, fromBlock } = job.data;

    if (action === 'poll') {
      const result = await this.indexerService.pollAll();
      this.logger.log(`Indexer poll: ${result.projects} projects, ${result.totalIndexed} new events`);
    } else if (action === 'reconcile') {
      const result = await this.indexerService.reconcile();
      this.logger.log(`Reconcile: ${result.matched} matched, ${result.failed} failed`);
    } else if (action === 'backfill' && chainId != null && saleAddress && fromBlock != null) {
      const result = await this.indexerService.backfill(chainId, saleAddress, fromBlock);
      this.logger.log(`Backfill ${saleAddress}: ${result.indexed} events`);
    }
  }
}
