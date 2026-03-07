import Link from 'next/link';
import { StatusBadge } from '@/components/shared/status-badge';
import type { Project } from '@/types/project';
import { cn } from '@/lib/utils';
import { ChevronRight } from 'lucide-react';

interface ProjectHeroProps {
  project: Project;
  className?: string;
}

export function ProjectHero({ project, className }: ProjectHeroProps) {
  return (
    <div className={cn('space-y-5', className)}>
      <nav className="flex items-center gap-2 text-sm text-muted-foreground">
        <Link href="/projects" className="hover:text-foreground">
          Projects
        </Link>
        <ChevronRight className="h-4 w-4" />
        <span className="text-foreground">{project.title}</span>
      </nav>
      <div className="flex flex-wrap items-center gap-3">
        <StatusBadge status={project.status as Project['status']} type="project" />
        {project.tokenSymbol ? (
          <span className="rounded-md bg-muted px-2.5 py-1 text-sm text-muted-foreground">
            {project.tokenName ?? project.tokenSymbol} ({project.tokenSymbol})
          </span>
        ) : null}
      </div>
      <h1 className="text-3xl font-bold tracking-tight md:text-4xl lg:text-5xl">
        {project.title}
      </h1>
      {project.shortDescription ? (
        <p className="max-w-2xl text-lg leading-relaxed text-muted-foreground">
          {project.shortDescription}
        </p>
      ) : null}
    </div>
  );
}
