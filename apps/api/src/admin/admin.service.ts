/**
 * ChainLaunch API — Admin Service
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import { UpdateAdminUserStatusDto } from './dto/update-admin-user-status.dto';
import { Prisma } from '@prisma/client';

@Injectable()
export class AdminService {
  constructor(private readonly prisma: PrismaService) {}

  async getDashboard() {
    const [
      totalUsers,
      activeUsers,
      totalProjects,
      publishedProjects,
      totalTransactions,
      confirmedTransactions,
      volumeResult,
      recentTransactions,
    ] = await Promise.all([
      this.prisma.user.count({ where: { deletedAt: null } }),
      this.prisma.user.count({
        where: { deletedAt: null, status: 'ACTIVE' },
      }),
      this.prisma.project.count({ where: { deletedAt: null } }),
      this.prisma.project.count({
        where: { deletedAt: null, status: 'PUBLISHED' },
      }),
      this.prisma.transaction.count(),
      this.prisma.transaction.count({
        where: { status: 'CONFIRMED' },
      }),
      this.prisma.transaction.aggregate({
        where: { status: 'CONFIRMED' },
        _sum: { amount: true },
      }),
      this.prisma.transaction.findMany({
        take: 10,
        orderBy: { createdAt: 'desc' },
        include: { project: { select: { title: true } } },
      }),
    ]);

    const totalVolume =
      volumeResult._sum.amount?.toString() ?? '0';

    return {
      totalUsers,
      activeUsers,
      totalProjects,
      publishedProjects,
      totalTransactions,
      confirmedTransactions,
      totalVolume,
      recentTransactions: recentTransactions.map((t) => ({
        id: t.id,
        userId: t.userId,
        projectId: t.projectId,
        projectTitle: t.project?.title,
        amount: t.amount.toString(),
        status: t.status,
        txHash: t.txHash ?? undefined,
        createdAt: t.createdAt.toISOString(),
      })),
    };
  }

  async getUsers(dto: QueryAdminUsersDto) {
    const {
      page = 1,
      limit = 20,
      search,
      status,
      sortBy = 'createdAt',
      sortOrder = 'desc',
    } = dto;
    const skip = (page - 1) * limit;

    const where: Prisma.UserWhereInput = { deletedAt: null };
    if (status) where.status = status;
    if (search?.trim()) {
      where.OR = [
        { email: { contains: search.trim(), mode: 'insensitive' } },
        {
          profile: {
            displayName: { contains: search.trim(), mode: 'insensitive' },
          },
        },
      ];
    }

    const orderBy: Prisma.UserOrderByWithRelationInput = {
      [sortBy]: sortOrder,
    };

    const [users, total] = await Promise.all([
      this.prisma.user.findMany({
        where,
        skip,
        take: limit,
        orderBy,
        include: {
          profile: { select: { displayName: true, avatarUrl: true } },
          walletAccounts: { select: { address: true, chainId: true } },
        },
      }),
      this.prisma.user.count({ where }),
    ]);

    return {
      data: users.map((u) => ({
        id: u.id,
        email: u.email,
        status: u.status,
        lastSeenAt: u.lastSeenAt,
        createdAt: u.createdAt,
        profile: u.profile,
        walletCount: u.walletAccounts.length,
      })),
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };
  }

  async getUserById(id: string) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
      include: {
        profile: true,
        walletAccounts: true,
        transactions: {
          take: 10,
          orderBy: { createdAt: 'desc' },
          include: { project: { select: { id: true, title: true, slug: true } } },
        },
      },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    return {
      id: user.id,
      email: user.email,
      status: user.status,
      lastSeenAt: user.lastSeenAt,
      createdAt: user.createdAt,
      profile: user.profile,
      walletAccounts: user.walletAccounts,
      recentTransactions: user.transactions.map((t) => ({
        id: t.id,
        projectId: t.projectId,
        project: t.project,
        amount: t.amount.toString(),
        status: t.status,
        txHash: t.txHash,
        createdAt: t.createdAt,
      })),
    };
  }

  async updateUserStatus(id: string, dto: UpdateAdminUserStatusDto) {
    const user = await this.prisma.user.findFirst({
      where: { id, deletedAt: null },
    });
    if (!user) {
      throw new NotFoundException('User not found');
    }
    await this.prisma.user.update({
      where: { id },
      data: { status: dto.status },
    });
    return this.getUserById(id);
  }

  async getProjects(page = 1, limit = 20, status?: string) {
    const pageNum = typeof page === 'number' && !Number.isNaN(page) ? page : parseInt(String(page), 10) || 1;
    const limitNum = typeof limit === 'number' && !Number.isNaN(limit) ? limit : parseInt(String(limit), 10) || 20;
    const skip = (pageNum - 1) * limitNum;
    const where: Prisma.ProjectWhereInput = { deletedAt: null };
    if (status && ['DRAFT', 'PUBLISHED', 'ARCHIVED', 'ENDED'].includes(status)) {
      where.status = status as 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'ENDED';
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limitNum,
        orderBy: { createdAt: 'desc' },
        include: {
          _count: { select: { transactions: true } },
          deployments: { take: 1 },
        },
      }),
      this.prisma.project.count({ where }),
    ]);

    return {
      data: projects.map((p) => ({
        id: p.id,
        title: p.title,
        slug: p.slug,
        description: p.description,
        shortDescription: p.shortDescription,
        imageUrl: p.imageUrl,
        websiteUrl: p.websiteUrl,
        twitterUrl: p.twitterUrl,
        discordUrl: p.discordUrl,
        contractAddress: p.contractAddress,
        tokenAddress: p.tokenAddress,
        chainId: p.chainId,
        tokenSymbol: p.tokenSymbol,
        tokenName: p.tokenName,
        tokenDecimals: p.tokenDecimals,
        saleRate: p.saleRate?.toString(),
        status: p.status,
        totalRaised: p.totalRaised.toString(),
        softCap: p.softCap?.toString(),
        hardCap: p.hardCap?.toString(),
        startDate: p.startDate,
        endDate: p.endDate,
        transactionCount: p._count.transactions,
        publishedAt: p.publishedAt,
        createdAt: p.createdAt,
        deployment: p.deployments[0]
          ? {
              ...p.deployments[0],
              deployedBlock:
                p.deployments[0].deployedBlock != null
                  ? String(p.deployments[0].deployedBlock)
                  : null,
            }
          : null,
      })),
      meta: {
        page: pageNum,
        limit: limitNum,
        total,
        totalPages: Math.ceil(total / limitNum),
      },
    };
  }

  async getProjectById(id: string) {
    const project = await this.prisma.project.findFirst({
      where: { id, deletedAt: null },
      include: {
        _count: { select: { transactions: true } },
        deployments: { take: 1 },
      },
    });
    if (!project) {
      throw new NotFoundException('Project not found');
    }
    const deployment = project.deployments[0];
    const { deployments: _deployments, ...rest } = project;
    return {
      ...rest,
      totalRaised: project.totalRaised.toString(),
      saleRate: project.saleRate?.toString(),
      softCap: project.softCap?.toString(),
      hardCap: project.hardCap?.toString(),
      deployment: deployment
        ? {
            ...deployment,
            deployedBlock:
              deployment.deployedBlock != null
                ? String(deployment.deployedBlock)
                : null,
          }
        : null,
    };
  }
}
