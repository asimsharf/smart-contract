/**
 * ChainLaunch API — Admin Dashboard Response DTO
 */

export interface AdminDashboardResponseDto {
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
