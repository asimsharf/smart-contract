'use client';

import { useState } from 'react';
import { useProjects } from '@/hooks/use-projects';
import { ProjectGrid } from '@/components/project/project-grid';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Search } from 'lucide-react';

export function ProjectsPageClient() {
  const [search, setSearch] = useState('');
  const [debouncedSearch, setDebouncedSearch] = useState('');

  const applySearch = () => setDebouncedSearch(search);

  const { data, isLoading, isError } = useProjects({
    status: 'PUBLISHED',
    search: debouncedSearch || undefined,
  });

  const projects = data?.data ?? [];

  return (
    <div className="space-y-8">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center">
        <div className="relative flex-1 sm:max-w-md">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by title or slug..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onBlur={applySearch}
            onKeyDown={(e) => e.key === 'Enter' && applySearch()}
            className="h-11 pl-10"
          />
        </div>
        <Button onClick={applySearch} variant="secondary" className="h-11">
          Search
        </Button>
      </div>
      <ProjectGrid
        projects={projects}
        isLoading={isLoading}
        isError={isError}
      />
    </div>
  );
}
