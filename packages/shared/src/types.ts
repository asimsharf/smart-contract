export type TransactionStatus =
  | 'SUBMITTED'
  | 'PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'REJECTED';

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
  publishedAt?: string;
  createdAt: string;
}
