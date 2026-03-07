'use client';

import { useAccount } from 'wagmi';
import { cn } from '@/lib/utils';

interface WalletSummaryProps {
  className?: string;
}

export function WalletSummary({ className }: WalletSummaryProps) {
  const { address, isConnected } = useAccount();

  if (!isConnected || !address) return null;

  const shortAddress = `${address.slice(0, 6)}...${address.slice(-4)}`;

  return (
    <div
      className={cn(
        'rounded-lg border bg-card px-4 py-3',
        className
      )}
    >
      <p className="text-sm text-muted-foreground">Connected</p>
      <p className="font-mono text-sm font-medium">{shortAddress}</p>
    </div>
  );
}
