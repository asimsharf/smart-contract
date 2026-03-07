/**
 * ChainLaunch API — Update Platform Setting DTO
 */

import {
  IsOptional,
  IsBoolean,
  IsString,
  MaxLength,
} from 'class-validator';

export class UpdatePlatformSettingDto {
  /** Any valid JSON value. Preserved as-is for Prisma Json type. */
  @IsOptional()
  valueJson?: Record<string, unknown> | unknown[] | string | number | boolean | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  description?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  category?: string;

  @IsOptional()
  @IsBoolean()
  isPublic?: boolean;
}
