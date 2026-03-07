/**
 * ChainLaunch API — Request Wallet Nonce DTO
 */

import { IsEthereumAddress } from 'class-validator';

export class RequestWalletNonceDto {
  @IsEthereumAddress({ message: 'Invalid Ethereum address' })
  address: string;
}
