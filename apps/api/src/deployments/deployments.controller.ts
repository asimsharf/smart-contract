/**
 * ChainLaunch API — Deployments Controller (Admin)
 */

import { Controller, Get, Post, Body, Param, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { DeploymentService } from './deployment.service';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { RolesGuard } from '../auth/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { AdminRole } from '../common/enums/role.enum';
import { DeployProjectDto } from './dto/deploy-project.dto';
import { RelinkProjectDto } from './dto/relink-project.dto';

@Controller('admin/deployments')
@UseGuards(AdminJwtAuthGuard, RolesGuard)
@Roles(AdminRole.SUPER_ADMIN, AdminRole.ADMIN)
@Throttle({ default: { limit: 500, ttl: 60000 } })
export class DeploymentsController {
  constructor(private readonly deploymentService: DeploymentService) {}

  @Post('deploy')
  async deploy(@Body() dto: DeployProjectDto) {
    const result = await this.deploymentService.deploy({
      projectId: dto.projectId,
      tokenName: dto.tokenName,
      tokenSymbol: dto.tokenSymbol,
      rate: dto.rate,
      softCap: dto.softCap,
      hardCap: dto.hardCap,
      startTime: dto.startTime,
      endTime: dto.endTime,
    });
    return { success: true, message: 'Contracts deployed', data: result };
  }

  @Post('relink/:projectId')
  async relink(
    @Param('projectId') projectId: string,
    @Body() dto: RelinkProjectDto,
  ) {
    const result = await this.deploymentService.relink(
      projectId,
      dto.tokenAddress,
      dto.saleAddress,
    );
    return { success: true, message: 'Contracts linked', data: result };
  }

  @Get('project/:projectId')
  async getDeployment(@Param('projectId') projectId: string) {
    const deployment = await this.deploymentService.getDeployment(projectId);
    return { success: true, message: 'Deployment', data: deployment };
  }
}
