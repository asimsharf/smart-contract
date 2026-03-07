import type { Project } from '@/types/project';
import type { ProjectStats } from '@/types/project';
import { cn } from '@/lib/utils';
import { Coins, Users, Target } from 'lucide-react';

interface ProjectStatsProps {
  project: Project;
  stats?: ProjectStats | null;
  className?: string;
}

export function ProjectStatsDisplay({ project, stats, className }: ProjectStatsProps) {
  const totalRaised = stats?.totalRaised ?? project.totalRaised;

  return (
    <div
      className={cn(
        'grid gap-4 rounded-xl border border-border bg-card p-6 shadow-sm sm:grid-cols-2 lg:grid-cols-4',
        className
      )}
    >
      <StatCard
        icon={<Coins className="h-5 w-5" />}
        label="Total Raised"
        value={`${totalRaised} ETH`}
      />
      {project.softCap ? (
        <StatCard
          icon={<Target className="h-5 w-5" />}
          label="Soft Cap"
          value={`${project.softCap} ETH`}
        />
      ) : null}
      {project.hardCap ? (
        <StatCard
          icon={<Target className="h-5 w-5" />}
          label="Hard Cap"
          value={`${project.hardCap} ETH`}
        />
      ) : null}
      {stats?.contributorCount != null ? (
        <StatCard
          icon={<Users className="h-5 w-5" />}
          label="Contributors"
          value={String(stats.contributorCount)}
        />
      ) : null}
    </div>
  );
}

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
}) {
  return (
    <div className="flex items-start gap-4 rounded-lg border border-border/50 bg-muted/30 p-4">
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-primary/10 text-primary">
        {icon}
      </div>
      <div className="min-w-0">
        <p className="text-sm font-medium text-muted-foreground">{label}</p>
        <p className="mt-1 truncate text-xl font-semibold">{value}</p>
      </div>
    </div>
  );
}
