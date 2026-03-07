import { BLOCK_EXPLORER_URL, CHAIN_ID } from './constants';

/**
 * Returns block explorer URL for a transaction hash.
 * Empty string for local chains (no explorer).
 */
export function getTxExplorerUrl(txHash: string): string {
  if (!BLOCK_EXPLORER_URL || !txHash) return '';
  const base = BLOCK_EXPLORER_URL.replace(/\/$/, '');
  if (CHAIN_ID === 31337) return '';
  return `${base}/tx/${txHash}`;
}
