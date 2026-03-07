/**
 * ChainLaunch API — User Dashboard Response
 */

export interface UserDashboardResponseDto {
  user: {
    id: string;
    walletAddress?: string;
    profile?: {
      displayName?: string;
      avatarUrl?: string;
    };
  };
  projectsParticipated: number;
  recentTransactions: Array<{
    id: string;
    projectId: string;
    projectTitle?: string;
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
