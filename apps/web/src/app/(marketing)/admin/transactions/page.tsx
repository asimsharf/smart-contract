'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { fetchAdminTransactions, requeueVerification } from '@/lib/api/admin';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { PageContainer } from '@/components/layout/page-container';
import { getTxExplorerUrl } from '@/lib/explorer';
import { RefreshCw, RotateCcw } from 'lucide-react';
import type { TransactionStatus } from '@/types/transaction';

export default function AdminTransactionsPage() {
  const queryClient = useQueryClient();
  const [filters, setFilters] = useState({
    page: 1,
    status: '',
    walletAddress: '',
    txHash: '',
  });

  const { data, isLoading, refetch, isFetching } = useQuery({
    queryKey: ['admin-transactions', filters],
    queryFn: async () => {
      const res = await fetchAdminTransactions({
        page: filters.page,
        limit: 20,
        status: filters.status || undefined,
        walletAddress: filters.walletAddress || undefined,
        txHash: filters.txHash || undefined,
      });
      return res;
    },
  });

  const requeueMutation = useMutation({
    mutationFn: requeueVerification,
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-transactions'] }),
  });

  const transactions = (data?.data ?? []) as Array<{
    id: string;
    projectId: string;
    project?: { id: string; title: string };
    txHash?: string;
    walletAddress: string;
    amount: string;
    tokenAmount?: string;
    status: string;
    failureReason?: string;
    createdAt: string;
  }>;
  const meta = data?.meta;

  return (
    <PageContainer className="py-12">
      <h1 className="text-3xl font-bold tracking-tight">Transactions</h1>
      <p className="mt-2 text-muted-foreground">
        Monitor and manage transaction verification
      </p>

      <div className="mt-6 flex flex-wrap gap-4">
        <Input
          placeholder="Wallet address"
          value={filters.walletAddress}
          onChange={(e) => setFilters((f) => ({ ...f, walletAddress: e.target.value }))}
          className="max-w-xs"
        />
        <Input
          placeholder="Tx hash"
          value={filters.txHash}
          onChange={(e) => setFilters((f) => ({ ...f, txHash: e.target.value }))}
          className="max-w-xs"
        />
        <select
          value={filters.status}
          onChange={(e) => setFilters((f) => ({ ...f, status: e.target.value }))}
          className="rounded-md border border-input bg-background px-3 py-2 text-sm"
        >
          <option value="">All statuses</option>
          <option value="SUBMITTED">Submitted</option>
          <option value="PENDING">Pending</option>
          <option value="CONFIRMED">Confirmed</option>
          <option value="FAILED">Failed</option>
          <option value="REJECTED">Rejected</option>
        </select>
        <Button variant="outline" size="sm" onClick={() => refetch()} disabled={isFetching}>
          <RefreshCw className={`h-4 w-4 ${isFetching ? 'animate-spin' : ''}`} />
          <span className="ml-2">Refresh</span>
        </Button>
      </div>

      {isLoading ? (
        <LoadingSkeleton className="mt-8 h-64 w-full" />
      ) : (
        <div className="mt-8 overflow-x-auto rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium">Project</th>
                <th className="px-4 py-3 text-left font-medium">Wallet</th>
                <th className="px-4 py-3 text-left font-medium">ETH</th>
                <th className="px-4 py-3 text-left font-medium">Tokens</th>
                <th className="px-4 py-3 text-left font-medium">Tx Hash</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Date</th>
                <th className="px-4 py-3 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {transactions.map((tx) => {
                const explorerUrl = tx.txHash ? getTxExplorerUrl(tx.txHash) : null;
                return (
                  <tr key={tx.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">
                      <Link
                        href={`/admin/projects/${tx.projectId}`}
                        className="text-primary hover:underline"
                      >
                        {tx.project?.title ?? tx.projectId}
                      </Link>
                    </td>
                    <td className="px-4 py-3 font-mono text-xs">
                      {tx.walletAddress.slice(0, 8)}…{tx.walletAddress.slice(-6)}
                    </td>
                    <td className="px-4 py-3">{tx.amount}</td>
                    <td className="px-4 py-3">{tx.tokenAmount ?? '—'}</td>
                    <td className="px-4 py-3">
                      {tx.txHash ? (
                        explorerUrl ? (
                          <a
                            href={explorerUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-mono text-xs text-primary hover:underline"
                          >
                            {tx.txHash.slice(0, 10)}…
                          </a>
                        ) : (
                          <span className="font-mono text-xs">{tx.txHash.slice(0, 10)}…</span>
                        )
                      ) : (
                        '—'
                      )}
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
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                    <td className="px-4 py-3">
                      {(tx.status === 'SUBMITTED' || tx.status === 'PENDING') && tx.txHash && (
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => requeueMutation.mutate(tx.id)}
                          disabled={requeueMutation.isPending}
                        >
                          <RotateCcw className="h-3 w-3" />
                          <span className="ml-1">Requeue</span>
                        </Button>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.total > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          Page {meta.page} of {meta.totalPages} ({meta.total} total)
        </p>
      )}
    </PageContainer>
  );
}
