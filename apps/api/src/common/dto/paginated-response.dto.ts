/**
 * ChainLaunch API — Paginated Response Meta DTO
 */

export interface PaginatedMetaDto {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface PaginatedResponseDto<T> {
  data: T[];
  meta: PaginatedMetaDto;
}
