'use client';

import { ProjectCard } from './project-card';
import { ProjectCardSkeleton } from '@/components/shared/loading-skeleton';
import { EmptyState } from '@/components/shared/empty-state';
import type { Project } from '@/types/project';

interface ProjectGridProps {
  projects: Project[] | undefined;
  isLoading: boolean;
  isError: boolean;
}

export function ProjectGrid({ projects, isLoading, isError }: ProjectGridProps) {
  if (isLoading) {
    return (
      <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
        {[1, 2, 3, 4, 5, 6].map((i) => (
          <ProjectCardSkeleton key={i} />
        ))}
      </div>
    );
  }

  if (isError) {
    return (
      <EmptyState
        title="Failed to load projects"
        description="Please try again later."
      />
    );
  }

  if (!projects?.length) {
    return (
      <EmptyState
        title="No projects yet"
        description="Check back later for new token launches."
      />
    );
  }

  return (
    <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
      {projects.map((project) => (
        <ProjectCard key={project.id} project={project} />
      ))}
    </div>
  );
}
