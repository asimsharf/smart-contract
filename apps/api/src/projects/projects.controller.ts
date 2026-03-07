/**
 * ChainLaunch API — Projects Controller
 */

import {
  Controller,
  Get,
  Post,
  Patch,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ProjectsService } from './projects.service';
import { Public } from '../common/decorators/public.decorator';
import { UserJwtAuthGuard } from '../auth/guards/user-jwt-auth.guard';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateProjectDto } from './dto/create-project.dto';
import { UpdateProjectDto } from './dto/update-project.dto';
import { QueryProjectsDto } from './dto/query-projects.dto';

@Controller('projects')
export class ProjectsController {
  constructor(private readonly projectsService: ProjectsService) {}

  @Public()
  @Get()
  async list(@Query() dto: QueryProjectsDto) {
    const result = await this.projectsService.findAll(dto, false);
    return { success: true, message: 'Projects', data: result.data, meta: result.meta };
  }

  @Public()
  @Get(':id')
  async getById(@Param('id') id: string) {
    const project = await this.projectsService.findByIdOrSlug(id, false);
    return { success: true, message: 'Project', data: project };
  }

  @Public()
  @Get(':id/stats')
  async getStats(@Param('id') id: string) {
    const stats = await this.projectsService.getStats(id);
    return { success: true, message: 'Project stats', data: stats };
  }

  @Post()
  @UseGuards(AdminJwtAuthGuard)
  async create(@Body() dto: CreateProjectDto, @CurrentUser('id') adminId: string) {
    const project = await this.projectsService.create(dto, adminId);
    return { success: true, message: 'Project created', data: project };
  }

  @Patch(':id')
  @UseGuards(AdminJwtAuthGuard)
  async update(
    @Param('id') id: string,
    @Body() dto: UpdateProjectDto,
    @CurrentUser('id') adminId: string,
  ) {
    const project = await this.projectsService.update(id, dto, adminId);
    return { success: true, message: 'Project updated', data: project };
  }

  @Post(':id/publish')
  @UseGuards(AdminJwtAuthGuard)
  async publish(@Param('id') id: string) {
    const project = await this.projectsService.publish(id);
    return { success: true, message: 'Project published', data: project };
  }

  @Post(':id/unpublish')
  @UseGuards(AdminJwtAuthGuard)
  async unpublish(@Param('id') id: string) {
    const project = await this.projectsService.unpublish(id);
    return { success: true, message: 'Project unpublished', data: project };
  }
}
