/**
 * ChainLaunch API — Signature Verification Service
 * Uses ethers.verifyMessage for production-grade wallet signature verification.
 */

import { Injectable } from '@nestjs/common';
import { verifyMessage } from 'ethers';

export interface VerifyResult {
  valid: boolean;
  recoveredAddress?: string;
  error?: string;
}

@Injectable()
export class SignatureVerificationService {
  /**
   * Verifies that the signature was produced by signing the given message
   * with the private key corresponding to the expected address.
   */
  async verify(message: string, signature: string, expectedAddress: string): Promise<VerifyResult> {
    try {
      const recoveredAddress = verifyMessage(message, signature);
      const normalizedRecovered = recoveredAddress.toLowerCase();
      const normalizedExpected = expectedAddress.toLowerCase();

      if (normalizedRecovered !== normalizedExpected) {
        return {
          valid: false,
          recoveredAddress: recoveredAddress,
          error: 'Address does not match signature',
        };
      }

      return { valid: true, recoveredAddress };
    } catch (err) {
      const error = err instanceof Error ? err.message : 'Invalid signature';
      return { valid: false, error };
    }
  }
}
