export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? 'ChainLaunch';
export const API_BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL ?? 'http://localhost:3001';
export const API_V1 = `${API_BASE_URL}/api/v1`;
export const CHAIN_ID = parseInt(process.env.NEXT_PUBLIC_CHAIN_ID ?? '31337', 10);

/** Block explorer base URL for tx links. Empty for local chains. */
export const BLOCK_EXPLORER_URL =
  process.env.NEXT_PUBLIC_BLOCK_EXPLORER_URL ?? (CHAIN_ID === 31337 ? '' : 'https://etherscan.io');
