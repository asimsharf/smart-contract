/**
 * ChainLaunch API — Users Service
 */

import { Injectable, ForbiddenException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { LinkWalletDto } from './dto/link-wallet.dto';

@Injectable()
export class UsersService {
  constructor(private readonly prisma: PrismaService) {}

  async getMe(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { profile: true, walletAccounts: true },
    });
    if (!user) return null;
    const primaryWallet = user.walletAccounts.find((w) => w.isPrimary) ?? user.walletAccounts[0];
    return {
      id: user.id,
      status: user.status,
      walletAddress: primaryWallet?.address,
      profile: user.profile,
      walletAccounts: user.walletAccounts,
    };
  }

  async updateProfile(userId: string, dto: UpdateProfileDto) {
    const profile = await this.prisma.profile.findUnique({
      where: { userId },
    });
    if (!profile) {
      await this.prisma.profile.create({
        data: { userId, ...dto },
      });
      return this.getMe(userId);
    }
    await this.prisma.profile.update({
      where: { userId },
      data: dto,
    });
    return this.getMe(userId);
  }

  async getWallets(userId: string) {
    const accounts = await this.prisma.walletAccount.findMany({
      where: { userId },
      orderBy: [{ isPrimary: 'desc' }, { createdAt: 'asc' }],
    });
    return accounts.map((a) => ({
      id: a.id,
      address: a.address,
      chainId: a.chainId,
      isPrimary: a.isPrimary,
      createdAt: a.createdAt,
    }));
  }

  /**
   * TEMPORARY: Wallet linking disabled.
   * Production requires nonce + signature flow (same as auth/wallet/verify).
   * Wallets are linked automatically on first wallet/verify.
   */
  async linkWallet(_userId: string, _dto: LinkWalletDto) {
    throw new ForbiddenException(
      'Wallet linking requires signature verification. Connect your wallet via the auth flow.',
    );
  }

  async getDashboard(userId: string) {
    const user = await this.prisma.user.findFirst({
      where: { id: userId, deletedAt: null },
      include: { profile: true, walletAccounts: true },
    });
    if (!user) return null;

    const [projectsParticipated, recentTransactions] = await Promise.all([
      this.prisma.transaction.groupBy({
        by: ['projectId'],
        where: { userId },
      }).then((r) => r.length),
      this.prisma.transaction.findMany({
        where: { userId },
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { project: { select: { title: true } } },
      }),
    ]);

    const primaryWallet = user.walletAccounts.find((w) => w.isPrimary) ?? user.walletAccounts[0];

    return {
      user: {
        id: user.id,
        walletAddress: primaryWallet?.address,
        profile: user.profile
          ? { displayName: user.profile.displayName, avatarUrl: user.profile.avatarUrl }
          : undefined,
      },
      projectsParticipated,
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        projectId: t.projectId,
        projectTitle: t.project.title,
        amount: t.amount.toString(),
        tokenAmount: t.tokenAmount?.toString(),
        txHash: t.txHash ?? undefined,
        status: t.status,
        failureReason: t.failureReason ?? undefined,
        createdAt: t.createdAt.toISOString(),
      })),
      linkedWallets: user.walletAccounts.map((w) => ({
        address: w.address,
        chainId: w.chainId,
        isPrimary: w.isPrimary,
      })),
    };
  }
}
