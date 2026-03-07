'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { useUserAuthStore } from '@/stores/user-auth.store';
import { useDashboard } from '@/hooks/use-dashboard';
import { TransactionHistory } from '@/components/dashboard/transaction-history';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Wallet, Rocket, ExternalLink } from 'lucide-react';

export default function DashboardPage() {
  const router = useRouter();
  const accessToken = useUserAuthStore((s) => s.accessToken);
  const { data: dashboard, isLoading, isError } = useDashboard();

  useEffect(() => {
    if (accessToken === null && !isLoading) {
      router.replace('/projects');
    }
  }, [accessToken, isLoading, router]);

  if (accessToken === null) {
    return (
      <PageContainer className="py-16">
        <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-border bg-muted/30 p-12 text-center">
          <Wallet className="mb-4 h-12 w-12 text-muted-foreground" />
          <h2 className="text-xl font-semibold">Connect your wallet</h2>
          <p className="mt-2 text-muted-foreground">
            Connect and sign in to view your dashboard.
          </p>
          <Button className="mt-6" onClick={() => router.push('/projects')}>
            Browse Projects
          </Button>
        </div>
      </PageContainer>
    );
  }

  if (isLoading) {
    return (
      <PageContainer className="py-12">
        <LoadingSkeleton className="mb-8 h-24 w-full" />
        <LoadingSkeleton className="mb-4 h-12 w-64" />
        <LoadingSkeleton className="h-48 w-full" />
      </PageContainer>
    );
  }

  if (isError || !dashboard) {
    return (
      <PageContainer className="py-12">
        <div className="rounded-xl border border-destructive/50 bg-destructive/10 p-6">
          <h2 className="font-semibold text-destructive">Failed to load dashboard</h2>
          <p className="mt-2 text-sm text-muted-foreground">
            Something went wrong. Please try again.
          </p>
          <Button variant="outline" className="mt-4" onClick={() => router.refresh()}>
            Retry
          </Button>
        </div>
      </PageContainer>
    );
  }

  const { user, projectsParticipated, recentTransactions, linkedWallets } = dashboard;

  return (
    <PageContainer className="py-12">
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight">Dashboard</h1>
        <p className="mt-2 text-muted-foreground">
          Your account overview and transaction history
        </p>
      </div>

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="lg:col-span-2 space-y-8">
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Account</h2>
            <div className="space-y-4">
              <div>
                <p className="text-sm text-muted-foreground">Wallet</p>
                <p className="font-mono text-sm">
                  {user.walletAddress
                    ? `${user.walletAddress.slice(0, 6)}…${user.walletAddress.slice(-4)}`
                    : '—'}
                </p>
              </div>
              {user.profile?.displayName && (
                <div>
                  <p className="text-sm text-muted-foreground">Display name</p>
                  <p>{user.profile.displayName}</p>
                </div>
              )}
              {linkedWallets && linkedWallets.length > 0 && (
                <div>
                  <p className="text-sm text-muted-foreground">Linked wallets</p>
                  <p className="text-sm">{linkedWallets.length} wallet(s)</p>
                </div>
              )}
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6">
            <TransactionHistory />
          </section>
        </div>

        <div className="space-y-6">
          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Summary</h2>
            <div className="space-y-4">
              <div className="flex items-center justify-between rounded-lg bg-muted/50 p-4">
                <span className="text-sm text-muted-foreground">Projects participated</span>
                <span className="text-2xl font-bold">{projectsParticipated}</span>
              </div>
              <div className="flex items-center justify-between rounded-lg bg-muted/50 p-4">
                <span className="text-sm text-muted-foreground">Recent transactions</span>
                <span className="text-2xl font-bold">{recentTransactions.length}</span>
              </div>
            </div>
          </section>

          <section className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Quick links</h2>
            <div className="space-y-2">
              <Link href="/projects">
                <Button variant="outline" className="w-full justify-start">
                  <Rocket className="mr-2 h-4 w-4" />
                  Browse projects
                </Button>
              </Link>
              {recentTransactions.length > 0 && (
                <Link href={`/projects/${recentTransactions[0].projectId}`}>
                  <Button variant="ghost" className="w-full justify-start">
                    <ExternalLink className="mr-2 h-4 w-4" />
                    Latest project
                  </Button>
                </Link>
              )}
            </div>
          </section>
        </div>
      </div>
    </PageContainer>
  );
}
