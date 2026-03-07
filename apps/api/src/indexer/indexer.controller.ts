/**
 * ChainLaunch API — Indexer Admin/Debug Controller
 */

import { Controller, Get, Post, Body, Query, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { IndexerService } from './indexer.service';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { INDEXER_QUEUE, IndexerJobPayload } from './indexer.queue';

@Controller('admin/indexer')
@UseGuards(AdminJwtAuthGuard)
@Throttle({ default: { limit: 500, ttl: 60000 } })
export class IndexerController {
  constructor(
    private readonly indexerService: IndexerService,
    @InjectQueue(INDEXER_QUEUE) private readonly indexerQueue: Queue<IndexerJobPayload>,
  ) {}

  @Get('state')
  async getState(@Query('chainId') chainId?: string) {
    const state = await this.indexerService.getIndexerState(
      chainId ? parseInt(chainId, 10) : undefined,
    );
    return {
      success: true,
      message: 'Indexer state',
      data: {
        ...state,
        progress: state.progress.map((p) => ({
          ...p,
          lastBlock: p.lastBlock.toString(),
        })),
      },
    };
  }

  @Post('poll')
  async triggerPoll() {
    await this.indexerQueue.add('poll', { action: 'poll' });
    return { success: true, message: 'Poll job queued' };
  }

  @Post('reconcile')
  async triggerReconcile() {
    const result = await this.indexerService.reconcile();
    return { success: true, message: 'Reconciled', data: result };
  }

  @Post('backfill')
  async backfill(
    @Body() body: { chainId: number; saleAddress: string; fromBlock: number },
  ) {
    const result = await this.indexerService.backfill(
      body.chainId,
      body.saleAddress,
      body.fromBlock,
    );
    return { success: true, message: 'Backfill complete', data: result };
  }
}
