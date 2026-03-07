export type TransactionStatus =
  | 'SUBMITTED'
  | 'PENDING'
  | 'CONFIRMED'
  | 'FAILED'
  | 'REJECTED';

export interface Transaction {
  id: string;
  projectId: string;
  project?: { id: string; title: string; slug: string };
  txHash?: string;
  amount: string;
  tokenAmount?: string;
  status: TransactionStatus;
  type: string;
  failureReason?: string;
  createdAt: string;
}

export interface TransactionsListResponse {
  data: Transaction[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateTransactionInput {
  projectId: string;
  txHash?: string;
  walletAddress: string;
  amount: number;
  tokenAmount?: number;
}
