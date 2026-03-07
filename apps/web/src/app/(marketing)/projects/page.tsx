import { ProjectsPageClient } from './projects-page-client';
import { PageContainer } from '@/components/layout/page-container';

export const metadata = {
  title: 'Projects — ChainLaunch',
  description: 'Browse token launch projects',
};

export default function ProjectsPage() {
  return (
    <PageContainer>
      <div className="mb-10">
        <h1 className="text-3xl font-bold tracking-tight md:text-4xl">Projects</h1>
        <p className="mt-2 text-lg text-muted-foreground">
          Browse published token launches
        </p>
      </div>
      <ProjectsPageClient />
    </PageContainer>
  );
}
