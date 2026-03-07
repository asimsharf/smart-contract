import { api } from './client';
import type { ApiResponse, PaginatedMeta } from './types';
import type { Project } from '@/types/project';
import type { ProjectStats } from '@/types/project';

export interface FetchProjectsParams {
  page?: number;
  limit?: number;
  status?: string;
  search?: string;
}

export async function fetchProjects(
  params: FetchProjectsParams = {}
): Promise<ApiResponse<Project[]> & { meta?: PaginatedMeta }> {
  const searchParams = new URLSearchParams();
  if (params.page) searchParams.set('page', String(params.page));
  if (params.limit) searchParams.set('limit', String(params.limit));
  if (params.status) searchParams.set('status', params.status);
  if (params.search) searchParams.set('search', params.search);
  const query = searchParams.toString();
  const path = query ? `/projects?${query}` : '/projects';
  return api.get<Project[]>(path);
}

export async function fetchProjectByIdOrSlug(
  idOrSlug: string
): Promise<ApiResponse<Project>> {
  return api.get<Project>(`/projects/${encodeURIComponent(idOrSlug)}`);
}

export async function fetchProjectStats(
  projectId: string
): Promise<ApiResponse<ProjectStats>> {
  return api.get<ProjectStats>(`/projects/${encodeURIComponent(projectId)}/stats`);
}
