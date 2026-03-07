/**
 * ChainLaunch API — Pagination Query DTO
 */

import { IsInt, IsOptional, Max, Min } from 'class-validator';
import { Type } from 'class-transformer';
import { API_CONSTANTS } from '../constants/api.constants';

export class PaginationQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number = API_CONSTANTS.DEFAULT_PAGE;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(API_CONSTANTS.MAX_LIMIT)
  limit?: number = API_CONSTANTS.DEFAULT_LIMIT;
}
