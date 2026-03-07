'use client';

import { useProject } from '@/hooks/use-project';
import { ProjectHero } from '@/components/project/project-hero';
import { ProjectStatsDisplay } from '@/components/project/project-stats';
import { ProjectTimeline } from '@/components/project/project-timeline';
import { TokenSaleWidget } from '@/components/project/token-sale-widget';
import { ProjectDetailSkeleton } from '@/components/shared/loading-skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import type { Project } from '@/types/project';
import { Coins } from 'lucide-react';

interface ProjectDetailClientProps {
  projectId: string;
  initialProject: Project;
}

export function ProjectDetailClient({
  projectId,
  initialProject,
}: ProjectDetailClientProps) {
  const { project, stats, isLoading, isError, error } = useProject(projectId);

  const displayProject = project ?? initialProject;

  if (isLoading && !project) {
    return <ProjectDetailSkeleton />;
  }

  if (isError) {
    return (
      <EmptyState
        title="Failed to load project"
        description={error?.message ?? 'Please try again later.'}
      />
    );
  }

  return (
    <div className="space-y-10">
      <ProjectHero project={displayProject} />

      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-4 font-semibold">Description</h2>
            <p className="whitespace-pre-wrap leading-relaxed text-muted-foreground">
              {displayProject.description}
            </p>
          </div>

          <ProjectStatsDisplay project={displayProject} stats={stats} />

          <ProjectTimeline project={displayProject} />
        </div>

        <div className="space-y-6 lg:sticky lg:top-24 lg:self-start">
          <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
            <h2 className="mb-5 flex items-center gap-2 font-semibold">
              <Coins className="h-5 w-5 text-muted-foreground" />
              Token Info
            </h2>
            <dl className="space-y-4">
              {displayProject.tokenSymbol && (
                <>
                  <div>
                    <dt className="text-sm text-muted-foreground">Symbol</dt>
                    <dd className="mt-1 font-medium">{displayProject.tokenSymbol}</dd>
                  </div>
                  {displayProject.tokenName && (
                    <div>
                      <dt className="text-sm text-muted-foreground">Name</dt>
                      <dd className="mt-1 font-medium">{displayProject.tokenName}</dd>
                    </div>
                  )}
                </>
              )}
              {displayProject.saleRate && (
                <div>
                  <dt className="text-sm text-muted-foreground">Rate</dt>
                  <dd className="mt-1 font-medium">{displayProject.saleRate} tokens/ETH</dd>
                </div>
              )}
              {displayProject.contractAddress && (
                <div>
                  <dt className="text-sm text-muted-foreground">Contract</dt>
                  <dd className="mt-1 break-all font-mono text-xs">
                    {displayProject.contractAddress}
                  </dd>
                </div>
              )}
            </dl>
          </div>

          <TokenSaleWidget project={displayProject} />
        </div>
      </div>
    </div>
  );
}
