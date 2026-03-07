/**
 * ChainLaunch API — Transactions Controller
 */

import {
  Controller,
  Get,
  Post,
  Body,
  Param,
  Query,
  UseGuards,
} from '@nestjs/common';
import { TransactionsService } from './transactions.service';
import { UserJwtAuthGuard } from '../auth/guards/user-jwt-auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import { CreateTransactionDto } from './dto/create-transaction.dto';
import { QueryTransactionsDto } from './dto/query-transactions.dto';

@Controller('transactions')
export class TransactionsController {
  constructor(private readonly transactionsService: TransactionsService) {}

  @Post()
  @UseGuards(UserJwtAuthGuard)
  async create(@Body() dto: CreateTransactionDto, @CurrentUser('id') userId: string) {
    const transaction = await this.transactionsService.create(dto, userId);
    return { success: true, message: 'Transaction recorded', data: transaction };
  }

  @Get()
  @UseGuards(UserJwtAuthGuard)
  async list(@Query() dto: QueryTransactionsDto, @CurrentUser('id') userId: string) {
    const result = await this.transactionsService.findByUser(userId, dto);
    return { success: true, message: 'Transactions', data: result.data, meta: result.meta };
  }

  @Get('project/:projectId')
  @UseGuards(UserJwtAuthGuard)
  async listByProject(
    @Param('projectId') projectId: string,
    @CurrentUser('id') userId: string,
  ) {
    const transactions = await this.transactionsService.findByProject(projectId, userId);
    return { success: true, message: 'Transactions', data: transactions };
  }

  @Get(':id')
  @UseGuards(UserJwtAuthGuard)
  async getById(@Param('id') id: string, @CurrentUser('id') userId: string) {
    const transaction = await this.transactionsService.findById(id, userId);
    return { success: true, message: 'Transaction', data: transaction };
  }
}
