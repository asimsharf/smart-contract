import { Module } from '@nestjs/common';
import { DeploymentService } from './deployment.service';
import { DeploymentsController } from './deployments.controller';
import { PrismaModule } from '../prisma/prisma.module';

@Module({
  imports: [PrismaModule],
  controllers: [DeploymentsController],
  providers: [DeploymentService],
  exports: [DeploymentService],
})
export class DeploymentsModule {}
