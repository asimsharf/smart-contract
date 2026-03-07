'use client';

import { useQuery } from '@tanstack/react-query';
import { fetchProjects } from '@/lib/api/projects';
import type { Project } from '@/types/project';

export interface UseProjectsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export function useProjects(params: UseProjectsParams = {}) {
  return useQuery({
    queryKey: ['projects', params],
    queryFn: async () => {
      const res = await fetchProjects(params);
      return res;
    },
  });
}
