/**
 * ChainLaunch API — Update Profile DTO
 */

import { IsOptional, IsString, IsUrl, MaxLength } from 'class-validator';

export class UpdateProfileDto {
  @IsOptional()
  @IsString()
  @MaxLength(100)
  displayName?: string;

  @IsOptional()
  @IsUrl()
  avatarUrl?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  bio?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  twitter?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  discord?: string;

  @IsOptional()
  @IsUrl()
  website?: string;
}
