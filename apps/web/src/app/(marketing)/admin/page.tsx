'use client';

import Link from 'next/link';
import { useAdminDashboard } from '@/hooks/use-admin-dashboard';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Users, FolderKanban, Receipt, TrendingUp } from 'lucide-react';

export default function AdminPage() {
  const { data, isLoading, isError } = useAdminDashboard();

  if (isLoading) {
    return (
      <PageContainer className="py-12">
        <LoadingSkeleton className="mb-8 h-12 w-64" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <LoadingSkeleton key={i} className="h-24 rounded-xl" />
          ))}
        </div>
      </PageContainer>
    );
  }

  if (isError || !data) {
    return (
      <PageContainer className="py-12">
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6">
          <h2 className="font-semibold text-destructive">Failed to load dashboard</h2>
          <p className="mt-2 text-sm text-muted-foreground">Please try again.</p>
        </div>
      </PageContainer>
    );
  }

  const stats = [
    { label: 'Total Users', value: data.totalUsers, icon: Users },
    { label: 'Published Projects', value: data.publishedProjects, icon: FolderKanban },
    { label: 'Confirmed Transactions', value: data.confirmedTransactions, icon: Receipt },
    { label: 'Total Volume (ETH)', value: data.totalVolume, icon: TrendingUp },
  ];

  return (
    <PageContainer className="py-12">
      <h1 className="text-3xl font-bold tracking-tight">Admin Dashboard</h1>
      <p className="mt-2 text-muted-foreground">
        Overview of platform metrics and recent activity
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div
            key={stat.label}
            className="rounded-xl border border-border bg-card p-6"
          >
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <stat.icon className="h-5 w-5" />
              </div>
              <div>
                <p className="text-sm text-muted-foreground">{stat.label}</p>
                <p className="text-2xl font-bold">{stat.value}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-10">
        <div className="flex items-center justify-between">
          <h2 className="text-xl font-semibold">Recent Transactions</h2>
          <Link href="/admin/transactions">
            <Button variant="outline" size="sm">View all</Button>
          </Link>
        </div>
        <div className="mt-4 overflow-hidden rounded-lg border border-border">
          {data.recentTransactions.length === 0 ? (
            <div className="p-8 text-center text-muted-foreground">
              No recent transactions
            </div>
          ) : (
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/50">
                  <th className="px-4 py-3 text-left font-medium">Project</th>
                  <th className="px-4 py-3 text-left font-medium">Amount</th>
                  <th className="px-4 py-3 text-left font-medium">Status</th>
                  <th className="px-4 py-3 text-left font-medium">Date</th>
                </tr>
              </thead>
              <tbody>
                {data.recentTransactions.map((tx) => (
                  <tr key={tx.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3">{tx.projectTitle ?? '—'}</td>
                    <td className="px-4 py-3">{tx.amount} ETH</td>
                    <td className="px-4 py-3">{tx.status}</td>
                    <td className="px-4 py-3 text-muted-foreground">
                      {new Date(tx.createdAt).toLocaleString()}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>
      </div>
    </PageContainer>
  );
}
