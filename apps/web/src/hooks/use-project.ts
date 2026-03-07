'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchProjectByIdOrSlug, fetchProjectStats } from '@/lib/api/projects';
import type { Project } from '@/types/project';
import type { ProjectStats } from '@/types/project';

export function useProject(idOrSlug: string | null) {
  const projectQuery = useQuery({
    queryKey: ['project', idOrSlug],
    queryFn: async () => {
      if (!idOrSlug) throw new Error('No project id');
      const res = await fetchProjectByIdOrSlug(idOrSlug);
      return res.data;
    },
    enabled: !!idOrSlug,
  });

  const statsQuery = useQuery({
    queryKey: ['project-stats', projectQuery.data?.id],
    queryFn: async () => {
      if (!projectQuery.data?.id) throw new Error('No project');
      const res = await fetchProjectStats(projectQuery.data.id);
      return res.data;
    },
    enabled: !!projectQuery.data?.id,
  });

  return {
    project: projectQuery.data,
    stats: statsQuery.data,
    isLoading: projectQuery.isLoading,
    isError: projectQuery.isError,
    error: projectQuery.error,
    refetch: projectQuery.refetch,
  };
}
