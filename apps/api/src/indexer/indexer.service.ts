/**
 * ChainLaunch API — Event Indexer Service
 * Polls TokensPurchased events, stores in DB, reconciles with transactions.
 * Production-safe: confirmations, de-duplication, idempotency.
 */

import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../prisma/prisma.service';
import { ethers } from 'ethers';
import { CHAINLAUNCH_SALE_EVENTS_ABI } from '@chainlaunch/shared';
import { TransactionStatus, VerificationMethod } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import {
  TRANSACTION_VERIFIER_QUEUE,
  VerifyTransactionJobPayload,
} from '../workers/transaction-verifier/transaction-verifier.queue';

const TOKENS_PURCHASED_TOPIC = ethers.id('TokensPurchased(address,uint256,uint256)');
const MAX_BLOCKS_PER_POLL = 2000;

@Injectable()
export class IndexerService {
  private readonly logger = new Logger(IndexerService.name);
  private readonly iface = new ethers.Interface(
    CHAINLAUNCH_SALE_EVENTS_ABI as unknown as ethers.InterfaceAbi,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly config: ConfigService,
    @InjectQueue(TRANSACTION_VERIFIER_QUEUE)
    private readonly verifierQueue: Queue<VerifyTransactionJobPayload>,
  ) {}

  private getRpcUrl(): string {
    return this.config.get<string>('blockchain.rpcUrl') ?? this.config.get<string>('RPC_URL', 'http://127.0.0.1:8545');
  }

  private getConfirmations(): number {
    return this.config.get<number>('indexer.confirmations', 3);
  }

  /**
   * Index TokensPurchased events for a sale contract from startBlock to endBlock.
   * Idempotent: skips already-indexed events via unique constraint.
   */
  async indexRange(
    chainId: number,
    saleAddress: string,
    startBlock: number,
    endBlock: number,
  ): Promise<{ indexed: number; lastBlock: number }> {
    const provider = new ethers.JsonRpcProvider(this.getRpcUrl());
    const currentBlock = await provider.getBlockNumber();
    const confirmations = this.getConfirmations();
    const safeEnd = Math.min(endBlock, currentBlock - confirmations);
    if (startBlock > safeEnd) {
      return { indexed: 0, lastBlock: startBlock - 1 };
    }

    const filter = {
      address: saleAddress,
      topics: [TOKENS_PURCHASED_TOPIC] as string[],
      fromBlock: startBlock,
      toBlock: safeEnd,
    };

    const logs = await provider.getLogs(filter);
    const project = await this.prisma.project.findFirst({
      where: {
        contractAddress: { equals: saleAddress, mode: 'insensitive' },
        chainId,
        deletedAt: null,
      },
    });

    let indexed = 0;
    for (const log of logs) {
      try {
        const parsed = this.iface.parseLog({
          topics: log.topics as string[],
          data: log.data,
        });
        if (!parsed || parsed.name !== 'TokensPurchased') continue;

        const buyer = (parsed.args[0] as string).toLowerCase();
        const ethAmount = parsed.args[1] as bigint;
        const tokenAmount = parsed.args[2] as bigint;

        await this.prisma.indexedEvent.upsert({
          where: {
            chainId_txHash_logIndex: {
              chainId,
              txHash: log.transactionHash,
              logIndex: log.index,
            },
          },
          create: {
            chainId,
            saleAddress: saleAddress.toLowerCase(),
            txHash: log.transactionHash,
            blockNumber: BigInt(log.blockNumber),
            logIndex: log.index,
            buyer,
            ethAmount: ethAmount.toString(),
            tokenAmount: ethers.formatEther(tokenAmount),
            projectId: project?.id ?? null,
          },
          update: {},
        });
        indexed++;
      } catch (err) {
        this.logger.warn(`Failed to index event ${log.transactionHash}:${log.index}`, err);
      }
    }

    const lastBlock = safeEnd;
    await this.prisma.indexedBlockProgress.upsert({
      where: {
        chainId_saleAddress: {
          chainId,
          saleAddress: saleAddress.toLowerCase(),
        },
      },
      create: {
        chainId,
        saleAddress: saleAddress.toLowerCase(),
        lastBlock: BigInt(lastBlock),
      },
      update: { lastBlock: BigInt(lastBlock) },
    });

    return { indexed, lastBlock };
  }

  /**
   * Poll all published projects with sale contracts.
   */
  async pollAll(): Promise<{ projects: number; totalIndexed: number }> {
    const projects = await this.prisma.project.findMany({
      where: {
        contractAddress: { not: null },
        status: 'PUBLISHED',
        deletedAt: null,
      },
      select: { id: true, contractAddress: true, chainId: true },
    });

    let totalIndexed = 0;
    const rpcUrl = this.getRpcUrl();
    const provider = new ethers.JsonRpcProvider(rpcUrl);
    const currentBlock = await provider.getBlockNumber();
    const confirmations = this.getConfirmations();

    for (const p of projects) {
      if (!p.contractAddress) continue;
      const saleAddress = p.contractAddress.toLowerCase();

      const progress = await this.prisma.indexedBlockProgress.findUnique({
        where: {
          chainId_saleAddress: { chainId: p.chainId, saleAddress },
        },
      });

      const startBlock = progress
        ? Number(progress.lastBlock) + 1
        : await this.getDeployBlock(p.chainId, p.contractAddress);

      const endBlock = Math.min(
        startBlock + MAX_BLOCKS_PER_POLL - 1,
        currentBlock - confirmations,
      );

      if (startBlock <= endBlock) {
        const result = await this.indexRange(
          p.chainId,
          p.contractAddress,
          startBlock,
          endBlock,
        );
        totalIndexed += result.indexed;
      }
    }

    return { projects: projects.length, totalIndexed };
  }

  private async getDeployBlock(chainId: number, saleAddress: string): Promise<number> {
    const deployment = await this.prisma.projectDeployment.findFirst({
      where: {
        project: {
          contractAddress: { equals: saleAddress, mode: 'insensitive' },
          chainId,
        },
      },
    });
    if (deployment?.deployedBlock) {
      return Number(deployment.deployedBlock);
    }
    return 0;
  }

  /**
   * Reconcile pending transactions against indexed events.
   * Idempotent: only updates SUBMITTED/PENDING transactions.
   */
  async reconcile(): Promise<{ matched: number; failed: number }> {
    const pending = await this.prisma.transaction.findMany({
      where: {
        status: { in: ['SUBMITTED', 'PENDING'] },
        txHash: { not: null },
      },
      include: { project: true },
    });

    let matched = 0;
    let failed = 0;

    for (const tx of pending) {
      if (!tx.txHash || !tx.project) continue;

      const event = await this.prisma.indexedEvent.findFirst({
        where: {
          txHash: tx.txHash,
          chainId: tx.chainId,
          saleAddress: tx.project.contractAddress?.toLowerCase(),
        },
      });

      if (event) {
        const expectedEth = ethers.parseEther(tx.amount.toString());
        const actualEth = BigInt(event.ethAmount);
        const expectedWallet = tx.walletAddress.toLowerCase();

        if (event.buyer === expectedWallet && actualEth === expectedEth) {
          await this.prisma.transaction.update({
            where: { id: tx.id },
            data: {
              status: 'CONFIRMED',
              tokenAmount: new Decimal(event.tokenAmount),
              blockNumber: event.blockNumber,
              verificationMethod: 'EVENT_INDEXER',
              verifiedAt: new Date(),
            },
          });
          await this.prisma.indexedEvent.update({
            where: { id: event.id },
            data: { reconciledAt: new Date(), projectId: tx.projectId },
          });
          await this.prisma.project.update({
            where: { id: tx.projectId },
            data: { totalRaised: { increment: tx.amount } },
          });
          matched++;
        } else {
          await this.prisma.transaction.update({
            where: { id: tx.id },
            data: {
              status: 'REJECTED',
              failureReason: event.buyer !== expectedWallet ? 'Buyer mismatch' : 'Amount mismatch',
              verificationMethod: 'EVENT_INDEXER',
            },
          });
          failed++;
        }
      }
    }

    return { matched, failed };
  }

  /**
   * Requeue verification for transactions not matched by indexer (fallback to RPC).
   */
  async requeueUnmatched(): Promise<number> {
    const pending = await this.prisma.transaction.findMany({
      where: {
        status: { in: ['SUBMITTED', 'PENDING'] },
        txHash: { not: null },
      },
      select: { id: true, txHash: true },
    });

    for (const tx of pending) {
      if (!tx.txHash) continue;
      const event = await this.prisma.indexedEvent.findFirst({
        where: { txHash: tx.txHash },
      });
      if (!event) {
        await this.verifierQueue.add('verifyTransaction', { txId: tx.id } as VerifyTransactionJobPayload);
      }
    }

    return pending.length;
  }

  async getIndexerState(chainId?: number) {
    const where = chainId ? { chainId } : {};
    const [progress, eventCount] = await Promise.all([
      this.prisma.indexedBlockProgress.findMany({ where }),
      this.prisma.indexedEvent.count({ where }),
    ]);
    return { progress, eventCount };
  }

  async backfill(chainId: number, saleAddress: string, fromBlock: number): Promise<{ indexed: number }> {
    const provider = new ethers.JsonRpcProvider(this.getRpcUrl());
    const currentBlock = await provider.getBlockNumber();
    const result = await this.indexRange(chainId, saleAddress, fromBlock, currentBlock);
    return { indexed: result.indexed };
  }
}
