import { api } from './client';
import type { ApiResponse } from './types';

const useAdmin = true;

export interface AdminDashboard {
  totalUsers: number;
  activeUsers: number;
  totalProjects: number;
  publishedProjects: number;
  totalTransactions: number;
  confirmedTransactions: number;
  totalVolume: string;
  recentTransactions: Array<{
    id: string;
    userId: string;
    projectId: string;
    projectTitle?: string;
    amount: string;
    status: string;
    txHash?: string;
    createdAt: string;
  }>;
}

export interface AdminProject {
  id: string;
  title: string;
  slug: string;
  description?: string;
  shortDescription?: string;
  imageUrl?: string;
  websiteUrl?: string;
  twitterUrl?: string;
  discordUrl?: string;
  contractAddress?: string;
  tokenAddress?: string;
  chainId: number;
  tokenSymbol?: string;
  tokenName?: string;
  tokenDecimals?: number;
  saleRate?: string;
  status: string;
  totalRaised: string;
  softCap?: string;
  hardCap?: string;
  startDate?: string;
  endDate?: string;
  transactionCount: number;
  publishedAt?: string;
  createdAt: string;
  deployment?: {
    tokenAddress: string;
    saleAddress: string;
    deployerAddress: string;
    tokenTxHash?: string;
    saleTxHash?: string;
  };
}

export async function fetchAdminDashboard(): Promise<ApiResponse<AdminDashboard>> {
  return api.get<AdminDashboard>('/admin/dashboard', useAdmin);
}

export async function fetchAdminProjects(params?: {
  page?: number;
  limit?: number;
  status?: string;
}): Promise<ApiResponse<AdminProject[]> & { meta?: { page: number; limit: number; total: number; totalPages: number } }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.status) search.set('status', params.status);
  const q = search.toString();
  return api.get(`/admin/projects${q ? `?${q}` : ''}`, useAdmin);
}

export async function fetchAdminProject(id: string): Promise<ApiResponse<AdminProject>> {
  return api.get<AdminProject>(`/admin/projects/${id}`, useAdmin);
}

export async function createProject(data: Record<string, unknown>): Promise<ApiResponse<AdminProject>> {
  return api.post<AdminProject>('/projects', data, useAdmin);
}

export async function updateProject(id: string, data: Record<string, unknown>): Promise<ApiResponse<AdminProject>> {
  return api.patch<AdminProject>(`/projects/${id}`, data, useAdmin);
}

export async function publishProject(id: string): Promise<ApiResponse<AdminProject>> {
  return api.post<AdminProject>(`/projects/${id}/publish`, {}, useAdmin);
}

export async function unpublishProject(id: string): Promise<ApiResponse<AdminProject>> {
  return api.post<AdminProject>(`/projects/${id}/unpublish`, {}, useAdmin);
}

export async function fetchAdminTransactions(params?: {
  page?: number;
  limit?: number;
  projectId?: string;
  status?: string;
  walletAddress?: string;
  txHash?: string;
}): Promise<ApiResponse<unknown[]> & { meta?: { page: number; limit: number; total: number; totalPages: number } }> {
  const search = new URLSearchParams();
  if (params?.page) search.set('page', String(params.page));
  if (params?.limit) search.set('limit', String(params.limit));
  if (params?.projectId) search.set('projectId', params.projectId);
  if (params?.status) search.set('status', params.status);
  if (params?.walletAddress) search.set('walletAddress', params.walletAddress);
  if (params?.txHash) search.set('txHash', params.txHash);
  const q = search.toString();
  return api.get(`/admin/transactions${q ? `?${q}` : ''}`, useAdmin);
}

export async function requeueVerification(txId: string): Promise<ApiResponse<{ queued: boolean }>> {
  return api.post<{ queued: boolean }>(`/admin/transactions/${txId}/requeue-verification`, {}, useAdmin);
}

export interface DeployParams {
  projectId: string;
  tokenName: string;
  tokenSymbol: string;
  rate: string;
  softCap: string;
  hardCap: string;
  startTime: number;
  endTime: number;
}

export async function deployContracts(params: DeployParams): Promise<ApiResponse<{
  projectId: string;
  chainId: number;
  tokenAddress: string;
  saleAddress: string;
  deployerAddress: string;
  tokenTxHash?: string;
  saleTxHash?: string;
}>> {
  return api.post('/admin/deployments/deploy', params, useAdmin);
}

export async function relinkContracts(projectId: string, tokenAddress: string, saleAddress: string): Promise<ApiResponse<unknown>> {
  return api.post(`/admin/deployments/relink/${projectId}`, { tokenAddress, saleAddress }, useAdmin);
}

export async function fetchDeployment(projectId: string): Promise<ApiResponse<unknown>> {
  return api.get(`/admin/deployments/project/${projectId}`, useAdmin);
}
