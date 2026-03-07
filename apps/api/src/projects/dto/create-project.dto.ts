/**
 * ChainLaunch API — Create Project DTO
 */

import {
  IsOptional,
  IsString,
  IsUrl,
  IsInt,
  IsNumber,
  IsDateString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateProjectDto {
  @IsString()
  @MaxLength(200)
  title: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  shortDescription?: string;

  @IsString()
  description: string;

  @IsOptional()
  @IsUrl()
  imageUrl?: string;

  @IsOptional()
  @IsUrl()
  websiteUrl?: string;

  @IsOptional()
  @IsUrl()
  twitterUrl?: string;

  @IsOptional()
  @IsUrl()
  discordUrl?: string;

  @IsOptional()
  @IsString()
  contractAddress?: string;

  @IsOptional()
  @IsString()
  tokenAddress?: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  chainId?: number;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  tokenSymbol?: string;

  @IsOptional()
  @IsString()
  @MaxLength(50)
  tokenName?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  tokenDecimals?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  saleRate?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  softCap?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  hardCap?: number;

  @IsOptional()
  @IsDateString()
  startDate?: string;

  @IsOptional()
  @IsDateString()
  endDate?: string;
}
