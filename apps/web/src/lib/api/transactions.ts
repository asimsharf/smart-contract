import { api } from './client';
import type { ApiResponse, PaginatedMeta } from './types';
import type { Transaction } from '@/types/transaction';
import type { CreateTransactionInput } from '@/types/transaction';

export interface FetchTransactionsParams {
  page?: number;
  limit?: number;
  projectId?: string;
  status?: string;
}

export async function fetchTransactions(
  params: FetchTransactionsParams = {}
): Promise<ApiResponse<Transaction[]> & { meta?: PaginatedMeta }> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.projectId) searchParams.set('projectId', params.projectId);
  if (params.status) searchParams.set('status', params.status);
  const query = searchParams.toString();
  const path = query ? `/transactions?${query}` : '/transactions';
  return api.get<Transaction[]>(path);
}

export async function submitTransaction(
  input: CreateTransactionInput
): Promise<ApiResponse<Transaction>> {
  return api.post<Transaction>('/transactions', input);
}
