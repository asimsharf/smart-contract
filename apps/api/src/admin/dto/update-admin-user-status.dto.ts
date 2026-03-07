/**
 * ChainLaunch API — Update Admin User Status DTO
 * Safe status changes only. No arbitrary patch.
 */

import { IsIn } from 'class-validator';
import { UserStatus } from '@prisma/client';

export class UpdateAdminUserStatusDto {
  @IsIn([UserStatus.ACTIVE, UserStatus.SUSPENDED, UserStatus.PENDING])
  status: UserStatus;
}
