'use client';

import { useState, useCallback } from 'react';
import { useAccount, useWriteContract, useWaitForTransactionReceipt } from 'wagmi';
import { parseEther } from 'viem';
import { getSaleContractConfig } from '@/lib/contracts/sale';
import { submitTransaction } from '@/lib/api/transactions';
import type { Project } from '@/types/project';

export interface BuyTokensState {
  isLoading: boolean;
  isSuccess: boolean;
  isError: boolean;
  error: Error | null;
  txHash: string | undefined;
}

export function useBuyTokens(project: Project | null) {
  const { address, isConnected } = useAccount();
  const [submitError, setSubmitError] = useState<Error | null>(null);

  const config = project ? getSaleContractConfig(project) : null;

  const {
    data: hash,
    writeContract,
    isPending: isWritePending,
    isError: isWriteError,
    error: writeError,
    reset,
  } = useWriteContract();

  const { isLoading: isConfirming, isSuccess } = useWaitForTransactionReceipt({
    hash,
  });

  const buy = useCallback(
    async (ethAmount: string) => {
      if (!project || !config || !address || !isConnected) {
        throw new Error('Wallet not connected or project unavailable');
      }

      setSubmitError(null);
      reset();

      const value = parseEther(ethAmount);

      writeContract({
        address: config.address,
        abi: config.abi,
        functionName: 'buyTokens',
        value,
      });
    },
    [project, config, address, isConnected, writeContract, reset]
  );

  const submitToBackend = useCallback(
    async (txHash: string, amount: number) => {
      if (!project || !address) return;
      setSubmitError(null);
      try {
        await submitTransaction({
          projectId: project.id,
          txHash,
          walletAddress: address,
          amount,
        });
      } catch (err) {
        setSubmitError(err instanceof Error ? err : new Error('Failed to submit'));
      }
    },
    [project, address]
  );

  const isLoading = isWritePending || isConfirming;
  const error = writeError ?? submitError;

  return {
    buy,
    submitToBackend,
    isLoading,
    isSuccess,
    isError: isWriteError || !!submitError,
    error,
    txHash: hash,
    canBuy: !!config && !!address && isConnected,
  };
}
