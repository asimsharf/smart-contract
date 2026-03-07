import { notFound } from 'next/navigation';
import { fetchProjectByIdOrSlug } from '@/lib/api/projects';
import { ProjectDetailClient } from './project-detail-client';
import { PageContainer } from '@/components/layout/page-container';

export const dynamic = 'force-dynamic';

interface ProjectDetailPageProps {
  params: Promise<{ id: string }>;
}

export async function generateMetadata({ params }: ProjectDetailPageProps) {
  const { id } = await params;
  const res = await fetchProjectByIdOrSlug(id).catch(() => null);
  const project = res?.data;
  if (!project) return { title: 'Project — ChainLaunch' };
  return {
    title: `${project.title} — ChainLaunch`,
    description: project.shortDescription ?? project.description,
  };
}

export default async function ProjectDetailPage({ params }: ProjectDetailPageProps) {
  const { id } = await params;
  const res = await fetchProjectByIdOrSlug(id).catch(() => null);
  const project = res?.data;

  if (!project) {
    notFound();
  }

  return (
    <PageContainer>
      <ProjectDetailClient projectId={project.id} initialProject={project} />
    </PageContainer>
  );
}
