import { Module } from '@nestjs/common';
import { BullModule } from '@nestjs/bullmq';
import { IndexerService } from './indexer.service';
import { IndexerProcessor } from './indexer.processor';
import { IndexerSchedulerService } from './indexer-scheduler.service';
import { IndexerController } from './indexer.controller';
import { INDEXER_QUEUE } from './indexer.queue';
import { TRANSACTION_VERIFIER_QUEUE } from '../workers/transaction-verifier/transaction-verifier.queue';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [
    PrismaModule,
    BullModule.registerQueue({ name: TRANSACTION_VERIFIER_QUEUE }),
    BullModule.registerQueue({
      name: INDEXER_QUEUE,
      defaultJobOptions: {
        attempts: 3,
        removeOnComplete: { count: 100 },
      },
    }),
  ],
  controllers: [IndexerController],
  providers: [IndexerService, IndexerProcessor, IndexerSchedulerService],
  exports: [IndexerService],
})
export class IndexerModule {}
