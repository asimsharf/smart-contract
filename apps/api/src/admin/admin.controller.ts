/**
 * ChainLaunch API — Admin Controller
 */

import {
  Controller,
  Get,
  Patch,
  Param,
  Body,
  Query,
  UseGuards,
} from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { AdminService } from './admin.service';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminRole } from '../common/enums/role.enum';
import { QueryAdminUsersDto } from './dto/query-admin-users.dto';
import { UpdateAdminUserStatusDto } from './dto/update-admin-user-status.dto';
import { IsInt, IsOptional, IsString, Min, Max } from 'class-validator';
import { Type } from 'class-transformer';
import { API_CONSTANTS } from '../common/constants/api.constants';

class AdminProjectsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = API_CONSTANTS.DEFAULT_PAGE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(API_CONSTANTS.MAX_LIMIT)
  limit?: number = API_CONSTANTS.DEFAULT_LIMIT;

  @IsOptional()
  @IsString()
  status?: string;
}

@Controller('admin')
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN, AdminRole.ADMIN, AdminRole.MODERATOR)
@Throttle({ default: { limit: 500, ttl: 60000 } })
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Get('dashboard')
  async getDashboard() {
    const data = await this.adminService.getDashboard();
    return { success: true, message: 'Admin dashboard', data };
  }

  @Get('users')
  async getUsers(@Query() dto: QueryAdminUsersDto) {
    const result = await this.adminService.getUsers(dto);
    return {
      success: true,
      message: 'Users list',
      data: result.data,
      meta: result.meta,
    };
  }

  @Get('users/:id')
  async getUserById(@Param('id') id: string) {
    const data = await this.adminService.getUserById(id);
    return { success: true, message: 'User detail', data };
  }

  @Patch('users/:id')
  async updateUserStatus(
    @Param('id') id: string,
    @Body() dto: UpdateAdminUserStatusDto,
  ) {
    const data = await this.adminService.updateUserStatus(id, dto);
    return { success: true, message: 'User updated', data };
  }

  @Get('projects')
  async getProjects(@Query() dto: AdminProjectsQueryDto & { status?: string }) {
    const result = await this.adminService.getProjects(dto.page, dto.limit, dto.status);
    return {
      success: true,
      message: 'Projects oversight',
      data: result.data,
      meta: result.meta,
    };
  }

  @Get('projects/:id')
  async getProjectById(@Param('id') id: string) {
    const data = await this.adminService.getProjectById(id);
    return { success: true, message: 'Project detail', data };
  }
}
