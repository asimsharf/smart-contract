/**
 * ChainLaunch API — Link Wallet DTO
 * Placeholder for future wallet linking flow (requires signature verification).
 */

import { IsEthereumAddress, IsInt, IsOptional, Min } from 'class-validator';

export class LinkWalletDto {
  @IsEthereumAddress({ message: 'Invalid Ethereum address' })
  address: string;

  @IsOptional()
  @IsInt()
  @Min(1)
  chainId?: number;
}
