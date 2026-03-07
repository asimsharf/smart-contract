/**
 * ChainLaunch API — Settings Controller
 * Public settings (isPublic only) and admin settings routes.
 */

import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { SettingsService } from './settings.service';
import { Public } from '../common/decorators/public.decorator';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminRole } from '../common/enums/role.enum';
import { UpdatePlatformSettingDto } from './dto/update-platform-setting.dto';

@Controller('settings')
export class SettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Public()
  @Get()
  async getPublicSettings() {
    const data = await this.settingsService.getPublicSettings();
    return { success: true, message: 'Public settings', data };
  }
}

@Controller('admin/settings')
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN, AdminRole.ADMIN)
@Throttle({ default: { limit: 500, ttl: 60000 } })
export class AdminSettingsController {
  constructor(private readonly settingsService: SettingsService) {}

  @Get()
  async getAllSettings() {
    const data = await this.settingsService.getAllSettings();
    return { success: true, message: 'All settings', data };
  }

  @Patch(':key')
  async updateSetting(
    @Param('key') key: string,
    @Body() dto: UpdatePlatformSettingDto,
  ) {
    const data = await this.settingsService.updateByKey(key, dto);
    return { success: true, message: 'Setting updated', data };
  }
}
