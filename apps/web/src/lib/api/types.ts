export interface ApiResponse<T> {
  success: boolean;
  message: string;
  data: T;
  meta?: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export interface PaginatedMeta {
  page: number;
  limit: number;
  total: number;
  totalPages: number;
}

export interface UserProfile {
  displayName?: string;
  avatarUrl?: string;
  bio?: string;
  twitter?: string;
  discord?: string;
  website?: string;
}

export interface Project {
  id: string;
  title: string;
  slug: string;
  description: string;
  shortDescription?: string;
  imageUrl?: string;
  websiteUrl?: string;
  twitterUrl?: string;
  discordUrl?: string;
  contractAddress?: string;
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
  publishedAt?: string;
  createdAt: string;
}

export interface Transaction {
  id: string;
  projectId: string;
  txHash?: string;
  amount: string;
  tokenAmount?: string;
  status: string;
  type: string;
  createdAt: string;
}

export type TransactionStatus = 'SUBMITTED' | 'PENDING' | 'CONFIRMED' | 'FAILED' | 'REJECTED';
