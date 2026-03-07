'use client';

import { useState, useEffect, useRef } from 'react';
import { ConnectWalletButton } from '@/components/wallet/connect-wallet-button';
import { useAccount } from 'wagmi';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useBuyTokens } from '@/hooks/use-buy-tokens';
import { useWalletAuth } from '@/hooks/use-wallet-auth';
import { useUserAuthStore } from '@/stores/user-auth.store';
import { estimateTokenAmount, parseRate, formatEth } from '@/lib/contracts/sale';
import { parseEther } from 'viem';
import type { Project } from '@/types/project';
import { cn } from '@/lib/utils';
import { Wallet, CheckCircle2 } from 'lucide-react';

interface TokenSaleWidgetProps {
  project: Project;
  className?: string;
}

export function TokenSaleWidget({ project, className }: TokenSaleWidgetProps) {
  const { isConnected } = useAccount();
  const accessToken = useUserAuthStore((s) => s.accessToken);
  const { login } = useWalletAuth();
  const { buy, isLoading, isSuccess, isError, error, canBuy, txHash, submitToBackend } =
    useBuyTokens(project);

  const [ethAmount, setEthAmount] = useState('');
  const [localError, setLocalError] = useState<string | null>(null);
  const [isSigningIn, setIsSigningIn] = useState(false);
  const submittedRef = useRef(false);

  const rate = parseRate(project.saleRate);
  const estimatedTokens =
    rate && ethAmount
      ? estimateTokenAmount(parseEther(ethAmount), rate)
      : null;

  useEffect(() => {
    if (isSuccess && txHash && !submittedRef.current) {
      const amount = parseFloat(ethAmount);
      if (amount > 0) {
        submittedRef.current = true;
        submitToBackend(txHash, amount);
      }
    }
  }, [isSuccess, txHash, ethAmount, submitToBackend]);

  const handleSignIn = async () => {
    setIsSigningIn(true);
    setLocalError(null);
    try {
      await login();
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Sign in failed');
    } finally {
      setIsSigningIn(false);
    }
  };

  const handleBuy = async () => {
    setLocalError(null);
    if (!ethAmount || parseFloat(ethAmount) <= 0) {
      setLocalError('Enter a valid amount');
      return;
    }
    if (!canBuy) {
      setLocalError('Connect wallet to continue');
      return;
    }
    if (!accessToken) {
      setLocalError('Sign in to record your purchase');
      return;
    }
    if (project.status !== 'PUBLISHED') {
      setLocalError('Sale is not active');
      return;
    }
    if (!project.contractAddress) {
      setLocalError('Contract not deployed');
      return;
    }

    try {
      await buy(ethAmount);
    } catch (err) {
      setLocalError(err instanceof Error ? err.message : 'Purchase failed');
    }
  };

  if (isSuccess && txHash) {
    return (
      <div
        className={cn(
          'rounded-xl border border-green-500/30 bg-green-500/5 p-6',
          className
        )}
      >
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-green-500/20">
            <CheckCircle2 className="h-5 w-5 text-green-600 dark:text-green-400" />
          </div>
          <div>
            <p className="font-semibold text-green-700 dark:text-green-300">
              Transaction submitted
            </p>
            <p className="text-sm text-muted-foreground">
              {txHash.slice(0, 10)}...{txHash.slice(-8)}
            </p>
          </div>
        </div>
        <p className="mt-4 text-sm text-muted-foreground">
          Your contribution will be verified shortly.
        </p>
      </div>
    );
  }

  if (!isConnected) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-xl border border-border bg-card p-8 shadow-sm',
          className
        )}
      >
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-muted">
          <Wallet className="h-6 w-6 text-muted-foreground" />
        </div>
        <p className="mb-2 text-center font-medium">Connect your wallet</p>
        <p className="mb-6 text-center text-sm text-muted-foreground">
          Connect your wallet to participate in this sale
        </p>
        <ConnectWalletButton variant="outline" />
      </div>
    );
  }

  if (!accessToken) {
    return (
      <div
        className={cn(
          'flex flex-col items-center justify-center rounded-xl border border-border bg-card p-8 shadow-sm',
          className
        )}
      >
        <p className="mb-2 text-center font-medium">Sign in to participate</p>
        <p className="mb-6 text-center text-sm text-muted-foreground">
          Sign in to record your purchase on-chain
        </p>
        {localError && (
          <p className="mb-4 text-center text-sm text-red-600 dark:text-red-400">
            {localError}
          </p>
        )}
        <Button onClick={handleSignIn} disabled={isSigningIn} variant="outline" size="lg">
          {isSigningIn ? 'Signing in...' : 'Sign in'}
        </Button>
      </div>
    );
  }

  const isDisabled =
    !canBuy ||
    project.status !== 'PUBLISHED' ||
    !project.contractAddress ||
    isLoading;

  const disabledReason = isLoading
    ? 'Confirming transaction...'
    : !project.contractAddress
      ? 'Contract not deployed for this project'
      : project.status !== 'PUBLISHED'
        ? 'Sale is not active'
        : !canBuy
          ? 'Connect your wallet to buy tokens'
          : null;

  const quickAmounts = ['0.1', '0.5', '1', '5'];

  return (
    <div className={cn('rounded-xl border border-border bg-card p-6 shadow-sm', className)}>
      <h3 className="mb-5 font-semibold">Buy Tokens</h3>
      <div className="space-y-4">
        <div>
          <label htmlFor="eth-amount" className="mb-2 block text-sm font-medium">
            Amount (ETH)
          </label>
          <Input
            id="eth-amount"
            type="number"
            min="0"
            step="any"
            placeholder="0.0"
            value={ethAmount}
            onChange={(e) => setEthAmount(e.target.value)}
            className="h-12 text-base"
          />
          <div className="mt-2 flex flex-wrap gap-2">
            {quickAmounts.map((amt) => (
              <button
                key={amt}
                type="button"
                onClick={() => setEthAmount(amt)}
                className="rounded-md border border-border bg-muted/50 px-3 py-1.5 text-xs font-medium transition-colors hover:bg-muted"
              >
                {amt} ETH
              </button>
            ))}
          </div>
        </div>
        {estimatedTokens && project.tokenSymbol ? (
          <div className="rounded-lg bg-muted/50 px-4 py-3">
            <p className="text-sm text-muted-foreground">
              You will receive ≈{' '}
              <span className="font-semibold text-foreground">
                {formatEth(estimatedTokens)} {project.tokenSymbol}
              </span>
            </p>
          </div>
        ) : null}
        {(localError || error) && (
          <p className="text-sm text-red-600 dark:text-red-400">
            {localError ?? error?.message}
          </p>
        )}
        <Button
          onClick={handleBuy}
          disabled={isDisabled}
          className="h-12 w-full text-base font-medium"
        >
          {isLoading ? 'Confirming...' : 'Buy Tokens'}
        </Button>
        {isDisabled && disabledReason && (
          <p className="text-center text-sm text-muted-foreground">
            {disabledReason}
          </p>
        )}
      </div>
    </div>
  );
}
