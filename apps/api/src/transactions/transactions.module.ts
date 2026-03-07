/**
 * ChainLaunch API — Transactions Module
 */

import { Module } from '@nestjs/common';
import { TransactionsController } from './transactions.controller';
import { AdminTransactionsController } from './admin-transactions.controller';
import { TransactionsService } from './transactions.service';
import { TransactionVerifierModule } from '../workers/transaction-verifier/transaction-verifier.module';

@Module({
  imports: [TransactionVerifierModule],
  controllers: [TransactionsController, AdminTransactionsController],
  providers: [TransactionsService],
  exports: [TransactionsService],
})
export class TransactionsModule {}
