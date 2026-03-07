/**
 * ChainLaunch API — Update Transaction Status DTO (Admin)
 */

import { IsEnum } from 'class-validator';
import { TransactionStatus } from '@prisma/client';

export class UpdateTransactionStatusDto {
  @IsEnum(TransactionStatus)
  status: TransactionStatus;
}
