'use client';

import Link from 'next/link';
import { useUserTransactions } from '@/hooks/use-user-transactions';
import { StatusBadge } from '@/components/shared/status-badge';
import { EmptyState } from '@/components/shared/empty-state';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Button } from '@/components/ui/button';
import { getTxExplorerUrl } from '@/lib/explorer';
import type { Transaction, TransactionStatus } from '@/types/transaction';
import { RefreshCw, ExternalLink } from 'lucide-react';

function formatDate(iso: string) {
  try {
    return new Date(iso).toLocaleString(undefined, {
      dateStyle: 'short',
      timeStyle: 'short',
    });
  }
  catch {
    return iso;
  }
}

function TxHashCell({ txHash }: { txHash?: string }) {
  const url = txHash ? getTxExplorerUrl(txHash) : null;
  if (!txHash) return <span className="text-muted-foreground">—</span>;
  if (!url) return <span className="font-mono text-sm">{txHash.slice(0, 10)}…</span>;
  return (
    <a
      href={url}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex items-center gap-1 font-mono text-sm text-primary hover:underline"
    >
      {txHash.slice(0, 10)}…
      <ExternalLink className="h-3 w-3" />
    </a>
  );
}

export function TransactionHistory() {
  const { data, isLoading, isError, refetch, isFetching } = useUserTransactions({
    page: 1,
    limit: 20,
  });

  if (isLoading) {
    return (
      <div className="space-y-4">
        <LoadingSkeleton className="h-12 w-full" />
        <LoadingSkeleton className="h-12 w-full" />
        <LoadingSkeleton className="h-12 w-full" />
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Failed to load transactions"
        description="Something went wrong. Try again."
        action={
          <Button variant="outline" onClick={() => refetch()}>
            Retry
          </Button>
        }
      />
    );
  }

  const transactions = data?.data ?? [];
  const meta = data?.meta;

  if (transactions.length === 0) {
    return (
      <EmptyState
        title="No transactions yet"
        description="Your token purchases will appear here."
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Transaction History</h3>
        <Button
          variant="ghost"
          size="sm"
          onClick={() => refetch()}
          disabled={isFetching}
        >
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span className="ml-2">Refresh</span>
        </Button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-border">
        <table className="w-full text-sm">
          <thead>
            <tr className="border-b border-border bg-muted/50">
              <th className="px-4 py-3 text-left font-medium">Project</th>
              <th className="px-4 py-3 text-left font-medium">ETH</th>
              <th className="px-4 py-3 text-left font-medium">Tokens</th>
              <th className="px-4 py-3 text-left font-medium">Tx Hash</th>
              <th className="px-4 py-3 text-left font-medium">Status</th>
              <th className="px-4 py-3 text-left font-medium">Date</th>
            </tr>
          </thead>
          <tbody>
            {transactions.map((tx: Transaction) => (
              <tr key={tx.id} className="border-b border-border last:border-0">
                <td className="px-4 py-3">
                  {tx.project ? (
                    <Link
                      href={`/projects/${tx.project.slug ?? tx.projectId}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {tx.project.title}
                    </Link>
                  ) : (
                    <span className="text-muted-foreground">—</span>
                  )}
                </td>
                <td className="px-4 py-3">{tx.amount} ETH</td>
                <td className="px-4 py-3">
                  {tx.tokenAmount ?? <span className="text-muted-foreground">—</span>}
                </td>
                <td className="px-4 py-3">
                  <TxHashCell txHash={tx.txHash} />
                </td>
                <td className="px-4 py-3">
                  <div className="space-y-1">
                    <StatusBadge status={tx.status as TransactionStatus} type="transaction" />
                    {tx.failureReason && (
                      <p className="text-xs text-destructive">{tx.failureReason}</p>
                    )}
                  </div>
                </td>
                <td className="px-4 py-3 text-muted-foreground">
                  {formatDate(tx.createdAt)}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {meta && meta.totalPages > 1 && (
        <p className="text-center text-sm text-muted-foreground">
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </p>
      )}
    </div>
  );
}
