/**
 * ChainLaunch API — Projects Service
 */

import {
  Injectable,
  NotFoundException,
  BadRequestException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CacheService } from '../cache/cache.service';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectsDto } from './dto/query-projects.dto';
import { ProjectStatus } from '@prisma/client';
import { Decimal } from '@prisma/client/runtime/library';

function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

@Injectable()
export class ProjectsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly cache: CacheService,
  ) {}

  async findAll(dto: QueryProjectsDto, adminView = false) {
    const { page = 1, limit = 20, status, search } = dto;
    const skip = (page - 1) * limit;

    if (!adminView) {
      const cached = await this.cache.getProjectList(page, limit, status, search);
      if (cached) return cached;
    }

    const where: Record<string, unknown> = { deletedAt: null };
    if (!adminView) {
      where.status = ProjectStatus.PUBLISHED;
    } else if (status) {
      where.status = status;
    }
    if (search) {
      where.OR = [
        { title: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
        { description: { contains: search, mode: 'insensitive' } },
      ];
    }

    const [projects, total] = await Promise.all([
      this.prisma.project.findMany({
        where,
        skip,
        take: limit,
        orderBy: { createdAt: 'desc' },
      }),
      this.prisma.project.count({ where }),
    ]);

    const result = {
      data: projects,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    };

    if (!adminView) {
      await this.cache.setProjectList(page, limit, result, status, search);
    }

    return result;
  }

  async findByIdOrSlug(idOrSlug: string, adminView = false) {
    if (!adminView) {
      const cached = await this.cache.getProjectDetail(idOrSlug);
      if (cached) return cached;
    }

    const isCuid = idOrSlug.length === 25 && !idOrSlug.includes('-');
    const where: Record<string, unknown> = {
      deletedAt: null,
      ...(isCuid ? { id: idOrSlug } : { slug: idOrSlug }),
    };
    if (!adminView) {
      where.status = ProjectStatus.PUBLISHED;
    }

    const project = await this.prisma.project.findFirst({ where });
    if (!project) {
      throw new NotFoundException('Project not found');
    }

    if (!adminView) {
      await this.cache.setProjectDetail(idOrSlug, project);
    }

    return project;
  }

  async getStats(projectId: string) {
    const cached = await this.cache.getProjectStats(projectId);
    if (cached) return cached;

    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    const contributorCount = await this.prisma.transaction.groupBy({
      by: ['userId'],
      where: { projectId, status: 'CONFIRMED' },
    });

    const stats = {
      totalRaised: project.totalRaised.toString(),
      contributorCount: contributorCount.length,
    };
    await this.cache.setProjectStats(projectId, stats);
    return stats;
  }

  async create(dto: CreateProjectDto, adminId: string) {
    const slug = slugify(dto.title);
    const existing = await this.prisma.project.findUnique({ where: { slug } });
    if (existing) {
      throw new ConflictException(`Project with slug "${slug}" already exists`);
    }

    const project = await this.prisma.project.create({
      data: {
        title: dto.title,
        slug,
        description: dto.description,
        shortDescription: dto.shortDescription,
        imageUrl: dto.imageUrl,
        websiteUrl: dto.websiteUrl,
        twitterUrl: dto.twitterUrl,
        discordUrl: dto.discordUrl,
        contractAddress: dto.contractAddress,
        tokenAddress: dto.tokenAddress,
        chainId: dto.chainId ?? 31337,
        tokenSymbol: dto.tokenSymbol,
        tokenName: dto.tokenName,
        tokenDecimals: dto.tokenDecimals ?? 18,
        saleRate: dto.saleRate != null ? new Decimal(dto.saleRate) : null,
        softCap: dto.softCap != null ? new Decimal(dto.softCap) : null,
        hardCap: dto.hardCap != null ? new Decimal(dto.hardCap) : null,
        startDate: dto.startDate ? new Date(dto.startDate) : null,
        endDate: dto.endDate ? new Date(dto.endDate) : null,
        status: ProjectStatus.DRAFT,
        createdBy: adminId,
        updatedBy: adminId,
      },
    });
    return project;
  }

  async update(projectId: string, dto: UpdateProjectDto, adminId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    const slug = dto.title ? slugify(dto.title) : undefined;
    if (slug && slug !== project.slug) {
      const existing = await this.prisma.project.findUnique({ where: { slug } });
      if (existing) {
        throw new ConflictException(`Project with slug "${slug}" already exists`);
      }
    }

    const updateData: Record<string, unknown> = { updatedBy: adminId };
    if (dto.title != null) updateData.title = dto.title;
    if (slug != null) updateData.slug = slug;
    if (dto.description != null) updateData.description = dto.description;
    if (dto.shortDescription != null) updateData.shortDescription = dto.shortDescription;
    if (dto.imageUrl != null) updateData.imageUrl = dto.imageUrl;
    if (dto.websiteUrl != null) updateData.websiteUrl = dto.websiteUrl;
    if (dto.twitterUrl != null) updateData.twitterUrl = dto.twitterUrl;
    if (dto.discordUrl != null) updateData.discordUrl = dto.discordUrl;
    if (dto.contractAddress != null) updateData.contractAddress = dto.contractAddress;
    if (dto.tokenAddress != null) updateData.tokenAddress = dto.tokenAddress;
    if (dto.chainId != null) updateData.chainId = dto.chainId;
    if (dto.tokenSymbol != null) updateData.tokenSymbol = dto.tokenSymbol;
    if (dto.tokenName != null) updateData.tokenName = dto.tokenName;
    if (dto.tokenDecimals != null) updateData.tokenDecimals = dto.tokenDecimals;
    if (dto.saleRate != null) updateData.saleRate = new Decimal(dto.saleRate);
    if (dto.softCap != null) updateData.softCap = new Decimal(dto.softCap);
    if (dto.hardCap != null) updateData.hardCap = new Decimal(dto.hardCap);
    if (dto.startDate != null) updateData.startDate = new Date(dto.startDate);
    if (dto.endDate != null) updateData.endDate = new Date(dto.endDate);

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: updateData,
    });
    await this.cache.invalidateProject(projectId, updated.slug);
    return updated;
  }

  async publish(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (project.status === ProjectStatus.PUBLISHED) {
      throw new BadRequestException('Project is already published');
    }

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: { status: ProjectStatus.PUBLISHED, publishedAt: new Date() },
    });
    await this.cache.invalidateProject(projectId, updated.slug);
    return updated;
  }

  async unpublish(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');
    if (project.status !== ProjectStatus.PUBLISHED) {
      throw new BadRequestException('Project is not published');
    }

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: { status: ProjectStatus.DRAFT, publishedAt: null },
    });
    await this.cache.invalidateProject(projectId, updated.slug);
    return updated;
  }

  async softDelete(projectId: string) {
    const project = await this.prisma.project.findFirst({
      where: { id: projectId, deletedAt: null },
    });
    if (!project) throw new NotFoundException('Project not found');

    const updated = await this.prisma.project.update({
      where: { id: projectId },
      data: { deletedAt: new Date(), status: ProjectStatus.ARCHIVED },
    });
    await this.cache.invalidateProject(projectId, updated.slug);
    return updated;
  }
}
