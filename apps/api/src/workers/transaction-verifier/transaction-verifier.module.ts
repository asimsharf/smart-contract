/**
 * ChainLaunch API — Transaction Verifier Module
 * BullMQ queue + worker for on-chain transaction verification.
 */

import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { TransactionVerifierProcessor } from './transaction-verifier.processor';
import { TransactionVerifierService } from './transaction-verifier.service';
import { TRANSACTION_VERIFIER_QUEUE } from './transaction-verifier.queue';
import { PrismaModule } from '../../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({
      name: TRANSACTION_VERIFIER_QUEUE,
      defaultJobOptions: {
        attempts: 10,
        backoff: {
          type: 'exponential',
          delay: 30_000,
        },
        removeOnComplete: { count: 1000 },
      },
    }),
  ],
  providers: [TransactionVerifierProcessor, TransactionVerifierService],
  exports: [TransactionVerifierService, BullModule],
})
export class TransactionVerifierModule {}
