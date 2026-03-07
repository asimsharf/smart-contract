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
  status: ProjectStatus;
  totalRaised: string;
  softCap?: string;
  hardCap?: string;
  startDate?: string;
  endDate?: string;
  publishedAt?: string;
  createdAt: string;
}

export type ProjectStatus = 'DRAFT' | 'PUBLISHED' | 'ARCHIVED' | 'ENDED';

export interface ProjectStats {
  totalRaised: string;
  contributorCount: number;
}
