import Link from 'next/link';
import { Button } from '@/components/ui/button';
import { PageContainer } from '@/components/layout/page-container';
import { FileQuestion } from 'lucide-react';

export default function ProjectNotFound() {
  return (
    <PageContainer>
      <div className="flex flex-col items-center justify-center py-24 text-center">
        <div className="mb-6 flex h-16 w-16 items-center justify-center rounded-full bg-muted">
          <FileQuestion className="h-8 w-8 text-muted-foreground" />
        </div>
        <h1 className="text-2xl font-bold md:text-3xl">Project not found</h1>
        <p className="mt-3 max-w-md text-muted-foreground">
          The project you're looking for doesn't exist or has been removed.
        </p>
        <Link href="/projects" className="mt-8">
          <Button size="lg">Back to Projects</Button>
        </Link>
      </div>
    </PageContainer>
  );
}
