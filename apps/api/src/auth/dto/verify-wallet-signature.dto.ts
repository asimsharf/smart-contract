/**
 * ChainLaunch API — Verify Wallet Signature DTO
 */

import { IsEthereumAddress, IsString, Matches, MinLength } from 'class-validator';

export class VerifyWalletSignatureDto {
  @IsEthereumAddress({ message: 'Invalid Ethereum address' })
  address: string;

  @IsString()
  @Matches(/^0x[a-fA-F0-9]+$/, { message: 'Signature must be 0x-prefixed hex' })
  @MinLength(132, { message: 'Signature too short (expected 65-byte compact format)' })
  signature: string;
}
