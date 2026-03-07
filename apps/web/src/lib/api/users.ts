import { api } from './client';
import type { ApiResponse } from './types';

export interface DashboardData {
  user: {
    id: string;
    walletAddress?: string;
    profile?: { displayName?: string; avatarUrl?: string };
  };
  projectsParticipated: number;
  recentTransactions: Array<{
    id: string;
    projectId: string;
    projectTitle: string;
    amount: string;
    status: string;
    createdAt: string;
  }>;
  linkedWallets: Array<{
    address: string;
    chainId: number;
    isPrimary: boolean;
  }>;
}

export async function fetchDashboard(): Promise<ApiResponse<DashboardData>> {
  return api.get<DashboardData>('/users/me/dashboard');
}
