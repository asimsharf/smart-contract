/**
 * ChainLaunch API — Health Controller
 * Liveness and readiness probes. DB, Redis, RPC checks.
 */

import { Controller, Get } from '@nestjs/common';
import { HealthService } from './health.service';
import { Public } from '../common/decorators/public.decorator';

@Controller('health')
@Public()
export class HealthController {
  constructor(private readonly healthService: HealthService) {}

  @Get()
  liveness() {
    return {
      success: true,
      message: 'OK',
      data: { status: 'live', timestamp: new Date().toISOString() },
    };
  }

  @Get('ready')
  async readiness() {
    const result = await this.healthService.getReadiness();
    const ready =
      result.database === 'ok' && result.redis === 'ok';
    return {
      success: ready,
      message: ready ? 'Ready' : 'Not ready',
      data: result,
    };
  }

  @Get('detailed')
  async detailed() {
    const result = await this.healthService.getReadiness();
    return {
      success: true,
      message: 'Health check',
      data: result,
    };
  }
}
