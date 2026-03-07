export const INDEXER_QUEUE = 'event-indexer';

export interface IndexerJobPayload {
  action: 'poll' | 'reconcile' | 'backfill';
  chainId?: number;
  saleAddress?: string;
  fromBlock?: number;
}
