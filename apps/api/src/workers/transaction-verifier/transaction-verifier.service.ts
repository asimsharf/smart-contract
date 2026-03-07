/**
 * ChainLaunch API — Transaction Verification Service
 * RPC lookup + TokensPurchased event validation.
 */

import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { PrismaService } from '../../prisma/prisma.service';
import { ethers } from 'ethers';
import { CHAINLAUNCH_SALE_EVENTS_ABI } from '@chainlaunch/shared';
import { TransactionStatus, VerificationMethod } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

const TOKENS_PURCHASED_TOPIC = ethers.id(
  'TokensPurchased(address,uint256,uint256)',
);

export interface VerifyResult {
  status: TransactionStatus;
  blockNumber?: bigint;
  tokenAmount?: string;
  failureReason?: string;
  verificationMethod: VerificationMethod;
}

@Injectable()
export class TransactionVerifierService {
  private readonly iface = new ethers.Interface(
    CHAINLAUNCH_SALE_EVENTS_ABI as unknown as ethers.InterfaceAbi,
  );

  constructor(
    private readonly prisma: PrismaService,
    private readonly configService: ConfigService,
  ) {}

  /**
   * Verify a transaction by txHash. Returns updated status and metadata.
   */
  async verify(txId: string): Promise<VerifyResult | null> {
    const transaction = await this.prisma.transaction.findUnique({
      where: { id: txId },
      include: { project: true },
    });

    if (!transaction) return null;
    if (!transaction.txHash) return null;

    const status = transaction.status;
    if (status === 'CONFIRMED' || status === 'FAILED' || status === 'REJECTED') {
      return null;
    }

    const rpcUrl = this.configService.get<string>('RPC_URL', 'http://127.0.0.1:8545');
    const provider = new ethers.JsonRpcProvider(rpcUrl);

    const receipt = await provider.getTransactionReceipt(transaction.txHash);

    if (!receipt) {
      return null;
    }

    if (receipt.status === 0) {
      return {
        status: 'FAILED',
        failureReason: 'Transaction reverted',
        verificationMethod: 'RPC',
      };
    }

    const contractAddress = transaction.project?.contractAddress;
    if (!contractAddress) {
      return {
        status: 'CONFIRMED',
        blockNumber: BigInt(receipt.blockNumber),
        verificationMethod: 'RPC',
      };
    }

    const log = receipt.logs.find(
      (l) =>
        l.address.toLowerCase() === contractAddress.toLowerCase() &&
        l.topics[0] === TOKENS_PURCHASED_TOPIC,
    );

    if (!log) {
      return {
        status: 'REJECTED',
        failureReason: 'TokensPurchased event not found',
        verificationMethod: 'RPC',
      };
    }

    const parsed = this.iface.parseLog({
      topics: log.topics as string[],
      data: log.data,
    });

    if (!parsed || parsed.name !== 'TokensPurchased') {
      return {
        status: 'REJECTED',
        failureReason: 'Invalid event data',
        verificationMethod: 'RPC',
      };
    }

    const buyer = parsed.args[0] as string;
    const ethAmount = parsed.args[1] as bigint;
    const tokenAmount = parsed.args[2] as bigint;

    const expectedWallet = transaction.walletAddress.toLowerCase();
    if (buyer.toLowerCase() !== expectedWallet) {
      return {
        status: 'REJECTED',
        failureReason: 'Buyer address mismatch',
        verificationMethod: 'RPC',
      };
    }

    const expectedEth = ethers.parseEther(transaction.amount.toString());
    if (ethAmount !== expectedEth) {
      return {
        status: 'REJECTED',
        failureReason: 'Amount mismatch',
        verificationMethod: 'RPC',
      };
    }

    return {
      status: 'CONFIRMED',
      blockNumber: BigInt(receipt.blockNumber),
      tokenAmount: ethers.formatEther(tokenAmount),
      verificationMethod: 'RPC',
    };
  }

  /**
   * Apply verification result to DB.
   */
  async applyResult(txId: string, result: VerifyResult): Promise<void> {
    const data: {
      status: TransactionStatus;
      blockNumber?: bigint;
      tokenAmount?: Decimal;
      verifiedAt?: Date;
      verificationMethod: VerificationMethod;
      failureReason?: string;
    } = {
      status: result.status,
      verificationMethod: result.verificationMethod,
    };

    if (result.blockNumber != null) {
      data.blockNumber = BigInt(result.blockNumber);
    }
    if (result.tokenAmount != null) {
      data.tokenAmount = new Decimal(result.tokenAmount);
    }
    if (result.status === 'CONFIRMED') {
      data.verifiedAt = new Date();
    }
    if (result.failureReason != null) {
      data.failureReason = result.failureReason;
    }

    await this.prisma.transaction.update({
      where: { id: txId },
      data,
    });

    if (result.status === 'CONFIRMED') {
      const tx = await this.prisma.transaction.findUnique({
        where: { id: txId },
        select: { projectId: true, amount: true },
      });
      if (tx) {
        await this.prisma.project.update({
          where: { id: tx.projectId },
          data: { totalRaised: { increment: tx.amount } },
        });
      }
    }
  }
}
