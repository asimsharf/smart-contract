/**
 * ChainLaunch API — Workers Module
 * BullMQ workers for transaction verification, event indexing.
 */

import { Module } from '@nestjs/common';
import { TransactionVerifierModule } from './transaction-verifier/transaction-verifier.module';

@Module({
  imports: [TransactionVerifierModule],
  exports: [TransactionVerifierModule],
})
export class WorkersModule {}
