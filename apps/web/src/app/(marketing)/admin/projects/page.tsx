'use client';

import { useState } from 'react';
import Link from 'next/link';
import { useQuery } from '@tanstack/react-query';
import { fetchAdminProjects } from '@/lib/api/admin';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { Plus } from 'lucide-react';
import type { ProjectStatus } from '@/types/project';

export default function AdminProjectsPage() {
  const [statusFilter, setStatusFilter] = useState<string>('');
  const { data, isLoading } = useQuery({
    queryKey: ['admin-projects', statusFilter],
    queryFn: async () => {
      const res = await fetchAdminProjects({
        page: 1,
        limit: 50,
        status: statusFilter || undefined,
      });
      return res;
    },
  });

  const projects = data?.data ?? [];
  const meta = data?.meta;

  return (
    <PageContainer className="py-12">
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="mt-2 text-muted-foreground">
            Manage token sale projects
          </p>
        </div>
        <Link href="/admin/projects/new">
          <Button>
            <Plus className="mr-2 h-4 w-4" />
            New Project
          </Button>
        </Link>
      </div>

      <div className="mt-6 flex gap-2">
        {['', 'DRAFT', 'PUBLISHED', 'ARCHIVED', 'ENDED'].map((s) => (
          <Button
            key={s || 'all'}
            variant={statusFilter === s ? 'default' : 'outline'}
            size="sm"
            onClick={() => setStatusFilter(s)}
          >
            {s || 'All'}
          </Button>
        ))}
      </div>

      {isLoading ? (
        <LoadingSkeleton className="mt-8 h-64 w-full" />
      ) : (
        <div className="mt-8 overflow-hidden rounded-lg border border-border">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border bg-muted/50">
                <th className="px-4 py-3 text-left font-medium">Title</th>
                <th className="px-4 py-3 text-left font-medium">Status</th>
                <th className="px-4 py-3 text-left font-medium">Raised</th>
                <th className="px-4 py-3 text-left font-medium">Contracts</th>
                <th className="px-4 py-3 text-left font-medium">Actions</th>
              </tr>
            </thead>
            <tbody>
              {projects.map((p: { id: string; title: string; status: string; totalRaised: string; contractAddress?: string; deployment?: unknown }) => (
                <tr key={p.id} className="border-b border-border last:border-0">
                  <td className="px-4 py-3">
                    <Link
                      href={`/admin/projects/${p.id}`}
                      className="font-medium text-primary hover:underline"
                    >
                      {p.title}
                    </Link>
                  </td>
                  <td className="px-4 py-3">
                    <StatusBadge status={p.status as ProjectStatus} type="project" />
                  </td>
                  <td className="px-4 py-3">{p.totalRaised} ETH</td>
                  <td className="px-4 py-3">
                    {p.contractAddress ? (
                      <span className="text-green-600 dark:text-green-400">Linked</span>
                    ) : (
                      <span className="text-muted-foreground">—</span>
                    )}
                  </td>
                  <td className="px-4 py-3">
                    <Link href={`/admin/projects/${p.id}`}>
                      <Button variant="ghost" size="sm">Edit</Button>
                    </Link>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {meta && meta.total > 0 && (
        <p className="mt-4 text-sm text-muted-foreground">
          {meta.total} project(s)
        </p>
      )}
    </PageContainer>
  );
}
