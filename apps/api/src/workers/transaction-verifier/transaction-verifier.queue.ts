/**
 * ChainLaunch API — Transaction Verifier Queue
 * Job payload and queue name constants.
 */

export const TRANSACTION_VERIFIER_QUEUE = 'transaction-verifier';

export interface VerifyTransactionJobPayload {
  txId: string;
}
