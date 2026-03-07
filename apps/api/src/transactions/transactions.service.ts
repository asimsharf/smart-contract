/**
 * ChainLaunch API — Transactions Service
 */

import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { InjectQueue } from '@nestjs/bullmq';
import { Queue } from 'bullmq';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';
import { TransactionStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';
import {
  TRANSACTION_VERIFIER_QUEUE,
  VerifyTransactionJobPayload,
} from '../workers/transaction-verifier/transaction-verifier.queue';

@Injectable()
export class TransactionsService {
  constructor(
    private readonly prisma: PrismaService,
    @InjectQueue(TRANSACTION_VERIFIER_QUEUE)
    private readonly verifierQueue: Queue<VerifyTransactionJobPayload>,
  ) {}

  async create(dto: CreateTransactionDto, userId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: dto.projectId, deletedAt: null, status: 'PUBLISHED' },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    const walletAddress = dto.walletAddress.toLowerCase();
    const accounts = await this.prisma.walletAccount.findMany({
      where: { userId },
    });
    const walletAccount = accounts.find(
      (a) => a.address.toLowerCase() === walletAddress,
    );
    if (!walletAccount) {
      throw new ForbiddenException('Wallet is not linked to your account');
    }

    if (dto.txHash) {
      const existing = await this.prisma.transaction.findUnique({
        where: { txHash: dto.txHash },
      });
      if (existing) {
        throw new BadRequestException('Transaction already recorded');
      }
    }

    const chainId = project.chainId;
    const status = dto.status ?? TransactionStatus.SUBMITTED;

    const transaction = await this.prisma.transaction.create({
      data: {
        userId,
        projectId: dto.projectId,
        txHash: dto.txHash ?? null,
        walletAddress,
        chainId,
        amount: new Decimal(dto.amount),
        tokenAmount: dto.tokenAmount != null ? new Decimal(dto.tokenAmount) : null,
        status,
        type: 'CONTRIBUTION',
      },
      include: { project: { select: { title: true } } },
    });

    if (status === TransactionStatus.CONFIRMED) {
      await this.prisma.project.update({
        where: { id: dto.projectId },
        data: {
          totalRaised: { increment: dto.amount },
        },
      });
    }

    if (
      transaction.txHash &&
      (status === TransactionStatus.SUBMITTED || status === TransactionStatus.PENDING)
    ) {
      await this.verifierQueue.add('verifyTransaction', {
        txId: transaction.id,
      } as VerifyTransactionJobPayload);
    }

    return transaction;
  }

  async findByUser(userId: string, dto: QueryTransactionsDto) {
    const { page = 1, limit = 20, projectId, status } = dto;
    const skip = (page - 1) * limit;

    const where: Record<string, unknown> = { userId };
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
        include: { project: { select: { id: true, title: true, slug: true } } },
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions.map((t) => ({
        id: t.id,
        projectId: t.projectId,
        project: t.project,
        txHash: t.txHash,
        amount: t.amount.toString(),
        tokenAmount: t.tokenAmount?.toString(),
        status: t.status,
        type: t.type,
        failureReason: t.failureReason ?? undefined,
        createdAt: t.createdAt,
      })),
      meta: { page, limit, total, totalPages: Math.ceil(total / limit) },
    };
  }

  async findById(id: string, userId: string) {
    const transaction = await this.prisma.transaction.findFirst({
      where: { id, userId },
      include: { project: true },
    });
    if (!transaction) {
      throw new NotFoundException('Transaction not found');
    }
    return transaction;
  }

  async findByProject(projectId: string, userId: string) {
    const transactions = await this.prisma.transaction.findMany({
      where: { projectId, userId },
      orderBy: { createdAt: 'desc' },
      include: { project: { select: { title: true } } },
    });
    return transactions;
  }

  async findAllAdmin(dto: QueryTransactionsDto) {
    const { page = 1, limit = 20, projectId, status, walletAddress, txHash } = dto;
    const pageNum = typeof page === 'number' && !Number.isNaN(page) ? page : parseInt(String(page), 10) || 1;
    const limitNum = typeof limit === 'number' && !Number.isNaN(limit) ? limit : parseInt(String(limit), 10) || 20;
    const skip = (pageNum - 1) * limitNum;

    const where: Record<string, unknown> = {};
    if (projectId) where.projectId = projectId;
    if (status) where.status = status;
    if (walletAddress) where.walletAddress = walletAddress.toLowerCase();
    if (txHash) where.txHash = txHash;

    const [transactions, total] = await Promise.all([
      this.prisma.transaction.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          project: { select: { id: true, title: true } },
          user: { select: { id: true, walletAccounts: { take: 1 } } },
        },
      }),
      this.prisma.transaction.count({ where }),
    ]);

    return {
      data: transactions.map((t) => ({
        ...t,
        amount: t.amount.toString(),
        tokenAmount: t.tokenAmount?.toString(),
        blockNumber: t.blockNumber != null ? String(t.blockNumber) : null,
      })),
      meta: { page: pageNum, limit: limitNum, total, totalPages: Math.ceil(total / limitNum) },
    };
  }

  async requeueVerification(txId: string): Promise<{ queued: boolean }> {
    const tx = await this.prisma.transaction.findFirst({
      where: { id: txId },
    });
    if (!tx) {
      throw new NotFoundException('Transaction not found');
    }
    if (tx.status !== TransactionStatus.SUBMITTED && tx.status !== TransactionStatus.PENDING) {
      throw new BadRequestException(
        `Cannot requeue: transaction is ${tx.status}. Only SUBMITTED or PENDING can be requeued.`,
      );
    }
    if (!tx.txHash) {
      throw new BadRequestException('Transaction has no txHash to verify');
    }

    await this.verifierQueue.add('verifyTransaction', { txId } as VerifyTransactionJobPayload);
    return { queued: true };
  }
}
