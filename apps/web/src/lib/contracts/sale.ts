import { parseEther, formatEther } from 'viem';
import { CHAINLAUNCH_SALE_ABI } from '@chainlaunch/shared';
import type { Project } from '@/types/project';

export { CHAINLAUNCH_SALE_ABI };

export function getSaleContractConfig(project: Project) {
  const address = project.contractAddress;
  if (!address) return null;
  return {
    address: address as `0x${string}`,
    abi: CHAINLAUNCH_SALE_ABI,
    chainId: project.chainId,
  };
}

export function parseRate(rate: string | undefined): bigint | null {
  if (!rate) return null;
  try {
    return parseEther(rate);
  } catch {
    return null;
  }
}

export function parseEthAmount(amount: string): bigint {
  return parseEther(amount);
}

export function formatEth(wei: bigint): string {
  return formatEther(wei);
}

export function estimateTokenAmount(
  ethAmount: bigint,
  ratePerEth: bigint
): bigint {
  return (ethAmount * ratePerEth) / parseEther('1');
}
