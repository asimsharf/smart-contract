/**
 * ChainLaunch API — Settings Service
 */

import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { UpdatePlatformSettingDto } from './dto/update-platform-setting.dto';

@Injectable()
export class SettingsService {
  constructor(private readonly prisma: PrismaService) {}

  async getPublicSettings() {
    const settings = await this.prisma.platformSetting.findMany({
      where: { isPublic: true },
      select: { key: true, valueJson: true },
    });
    return Object.fromEntries(
      settings.map((s) => [s.key, s.valueJson ?? null]),
    );
  }

  async getAllSettings() {
    return this.prisma.platformSetting.findMany({
      orderBy: { key: 'asc' },
    });
  }

  async updateByKey(key: string, dto: UpdatePlatformSettingDto) {
    const existing = await this.prisma.platformSetting.findUnique({
      where: { key },
    });
    if (!existing) {
      throw new NotFoundException(`Setting '${key}' not found`);
    }

    const data: Record<string, unknown> = {};
    if (dto.valueJson !== undefined) data.valueJson = dto.valueJson;
    if (dto.description !== undefined) data.description = dto.description;
    if (dto.category !== undefined) data.category = dto.category;
    if (dto.isPublic !== undefined) data.isPublic = dto.isPublic;

    return this.prisma.platformSetting.update({
      where: { key },
      data,
    });
  }
}
