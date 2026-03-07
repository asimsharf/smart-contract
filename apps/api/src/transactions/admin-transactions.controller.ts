/**
 * ChainLaunch API — Admin Transactions Controller
 */

import { Controller, Get, Post, Query, Param, UseGuards } from '@nestjs/common';
import { Throttle } from '@nestjs/throttler';
import { TransactionsService } from './transactions.service';
import { AdminJwtAuthGuard } from '../auth/guards/admin-jwt-auth.guard';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Controller('admin/transactions')
@UseGuards(AdminJwtAuthGuard)
@Throttle({ default: { limit: 500, ttl: 60000 } })
export class AdminTransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Get()
  async list(@Query() dto: QueryTransactionsDto) {
    const result = await this.transactionsService.findAllAdmin(dto);
    return { success: true, message: 'All transactions', data: result.data, meta: result.meta };
  }

  @Post(':id/requeue-verification')
  async requeueVerification(@Param('id') id: string) {
    const result = await this.transactionsService.requeueVerification(id);
    return { success: true, message: 'Verification job queued', data: result };
  }
}
