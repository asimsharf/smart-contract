import Link from 'next/link';
import { StatusBadge } from '@/components/shared/status-badge';
import type { Project } from '@/types/project';
import { cn } from '@/lib/utils';
import { ArrowRight, Coins } from 'lucide-react';

interface ProjectCardProps {
  project: Project;
  className?: string;
}

export function ProjectCard({ project, className }: ProjectCardProps) {
  return (
    <Link
      href={`/projects/${project.slug}`}
      className={cn(
        'group block rounded-xl border border-border bg-card p-6 shadow-sm transition-all duration-200',
        'hover:border-primary/30 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2',
        className
      )}
    >
      <div className="mb-4 flex items-start justify-between gap-3">
        <h3 className="font-semibold leading-tight text-foreground group-hover:text-primary">
          {project.title}
        </h3>
        <StatusBadge status={project.status as Project['status']} type="project" />
      </div>
      {project.shortDescription ? (
        <p className="mb-5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {project.shortDescription}
        </p>
      ) : (
        <p className="mb-5 line-clamp-2 text-sm leading-relaxed text-muted-foreground">
          {project.description}
        </p>
      )}
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
        {project.tokenSymbol ? (
          <span className="flex items-center gap-1.5 text-muted-foreground">
            <Coins className="h-3.5 w-3.5" />
            <span className="font-medium text-foreground">{project.tokenSymbol}</span>
          </span>
        ) : null}
        <span className="text-muted-foreground">
          Raised <span className="font-medium text-foreground">{project.totalRaised} ETH</span>
        </span>
        {project.hardCap ? (
          <span className="text-muted-foreground">
            Cap <span className="font-medium text-foreground">{project.hardCap} ETH</span>
          </span>
        ) : null}
      </div>
      <div className="mt-4 flex items-center text-sm font-medium text-primary opacity-0 transition-opacity group-hover:opacity-100">
        View details
        <ArrowRight className="ml-1 h-4 w-4" />
      </div>
    </Link>
  );
}
