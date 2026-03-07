/**
 * ChainLaunch API — Hash Utilities
 */

import * as crypto from 'crypto';

export function hashRefreshToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}

export function generateSecureNonce(): string {
  return crypto.randomBytes(32).toString('hex');
}
