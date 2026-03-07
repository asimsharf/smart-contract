/**
 * ChainLaunch API — Transaction Verifier Processor
 * BullMQ worker: RPC check + event validation → DB update.
 */

import { Processor, WorkerHost } from '@nestjs/bullmq';
import { Logger } from '@nestjs/common';
import { Job } from 'bullmq';
import { TransactionVerifierService } from './transaction-verifier.service';
import {
  TRANSACTION_VERIFIER_QUEUE,
  VerifyTransactionJobPayload,
} from './transaction-verifier.queue';

@Processor(TRANSACTION_VERIFIER_QUEUE, {
  concurrency: 1,
})
export class TransactionVerifierProcessor extends WorkerHost {
  private readonly logger = new Logger(TransactionVerifierProcessor.name);

  constructor(private readonly verifierService: TransactionVerifierService) {
    super();
  }

  async process(job: Job<VerifyTransactionJobPayload>): Promise<void> {
    const { txId } = job.data;

    this.logger.debug(`Processing verification for tx ${txId}`);

    const result = await this.verifierService.verify(txId);

    if (!result) {
      this.logger.debug(`Tx ${txId}: no update (pending or already final)`);
      throw new Error('RETRY');
    }

    await this.verifierService.applyResult(txId, result);

    this.logger.log(
      `Tx ${txId} verified: ${result.status}${result.failureReason ? ` (${result.failureReason})` : ''}`,
    );
  }
}
