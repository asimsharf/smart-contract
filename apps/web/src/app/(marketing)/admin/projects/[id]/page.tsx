'use client';

import { useState } from 'react';
import { useParams, useRouter } from 'next/navigation';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import Link from 'next/link';
import {
  fetchAdminProject,
  updateProject,
  publishProject,
  unpublishProject,
  deployContracts,
  relinkContracts,
  fetchDeployment,
} from '@/lib/api/admin';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { StatusBadge } from '@/components/shared/status-badge';
import { LoadingSkeleton } from '@/components/shared/loading-skeleton';
import { ArrowLeft, Rocket, Link2 } from 'lucide-react';
import type { ProjectStatus } from '@/types/project';

export default function AdminProjectEditPage() {
  const params = useParams();
  const router = useRouter();
  const queryClient = useQueryClient();
  const id = params.id as string;

  const [relinkForm, setRelinkForm] = useState({ tokenAddress: '', saleAddress: '' });
  const [deployForm, setDeployForm] = useState({
    tokenName: '',
    tokenSymbol: '',
    rate: '1000',
    softCap: '1',
    hardCap: '100',
    startTime: Math.floor(Date.now() / 1000).toString(),
    endTime: Math.floor(Date.now() / 1000 + 30 * 24 * 60 * 60).toString(),
  });
  const [error, setError] = useState<string | null>(null);

  const { data: project, isLoading } = useQuery({
    queryKey: ['admin-project', id],
    queryFn: async () => {
      const res = await fetchAdminProject(id);
      return res.data;
    },
    enabled: !!id,
  });

  const { data: deployment } = useQuery({
    queryKey: ['deployment', id],
    queryFn: async () => {
      const res = await fetchDeployment(id);
      return res.data;
    },
    enabled: !!id,
  });

  const updateMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) => updateProject(id, data),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-project', id] }),
    onError: (err: Error) => setError(err.message),
  });

  const publishMutation = useMutation({
    mutationFn: () => publishProject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-project', id] }),
    onError: (err: Error) => setError(err.message),
  });

  const unpublishMutation = useMutation({
    mutationFn: () => unpublishProject(id),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['admin-project', id] }),
    onError: (err: Error) => setError(err.message),
  });

  const deployMutation = useMutation({
    mutationFn: () =>
      deployContracts({
        projectId: id,
        tokenName: deployForm.tokenName || (project?.title ?? 'Token'),
        tokenSymbol: deployForm.tokenSymbol || (project?.tokenSymbol ?? 'TKN'),
        rate: deployForm.rate,
        softCap: deployForm.softCap,
        hardCap: deployForm.hardCap,
        startTime: parseInt(deployForm.startTime, 10),
        endTime: parseInt(deployForm.endTime, 10),
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-project', id] });
      queryClient.invalidateQueries({ queryKey: ['deployment', id] });
    },
    onError: (err: Error) => setError(err.message),
  });

  const relinkMutation = useMutation({
    mutationFn: () =>
      relinkContracts(id, relinkForm.tokenAddress, relinkForm.saleAddress),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['admin-project', id] });
      queryClient.invalidateQueries({ queryKey: ['deployment', id] });
      setRelinkForm({ tokenAddress: '', saleAddress: '' });
    },
    onError: (err: Error) => setError(err.message),
  });

  if (isLoading || !project) {
    return <LoadingSkeleton className="h-96 w-full" />;
  }

  return (
    <PageContainer className="py-12">
      <Link
        href="/admin/projects"
        className="mb-6 inline-flex items-center gap-2 text-sm text-muted-foreground hover:text-foreground"
      >
        <ArrowLeft className="h-4 w-4" />
        Back to projects
      </Link>

      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">{project.title}</h1>
          <div className="mt-2 flex items-center gap-2">
            <StatusBadge status={project.status as ProjectStatus} type="project" />
            <span className="text-sm text-muted-foreground">{project.slug}</span>
          </div>
        </div>
        <div className="flex gap-2">
          {project.status === 'PUBLISHED' ? (
            <Button
              variant="outline"
              onClick={() => unpublishMutation.mutate()}
              disabled={unpublishMutation.isPending}
            >
              Unpublish
            </Button>
          ) : (
            <Button
              onClick={() => publishMutation.mutate()}
              disabled={publishMutation.isPending || !project.contractAddress}
            >
              Publish
            </Button>
          )}
          <Link href={`/projects/${project.slug}`}>
            <Button variant="outline">View public page</Button>
          </Link>
        </div>
      </div>

      {error && (
        <div className="mt-6 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-sm text-destructive">
          {error}
        </div>
      )}

      <div className="mt-10 grid gap-8 lg:grid-cols-2">
        <section className="rounded-xl border border-border bg-card p-6">
          <h2 className="mb-4 text-lg font-semibold">Project Details</h2>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              const form = e.target as HTMLFormElement;
              updateMutation.mutate({
                title: (form.elements.namedItem('title') as HTMLInputElement)?.value,
                description: (form.elements.namedItem('description') as HTMLTextAreaElement)?.value,
                tokenSymbol: (form.elements.namedItem('tokenSymbol') as HTMLInputElement)?.value || undefined,
                tokenName: (form.elements.namedItem('tokenName') as HTMLInputElement)?.value || undefined,
                saleRate: (form.elements.namedItem('saleRate') as HTMLInputElement)?.value || undefined,
                softCap: (form.elements.namedItem('softCap') as HTMLInputElement)?.value || undefined,
                hardCap: (form.elements.namedItem('hardCap') as HTMLInputElement)?.value || undefined,
              });
            }}
            className="space-y-4"
          >
            <div>
              <label className="block text-sm font-medium">Title</label>
              <Input name="title" defaultValue={project.title} className="mt-1" />
            </div>
            <div>
              <label className="block text-sm font-medium">Description</label>
              <textarea
                name="description"
                defaultValue={project.description}
                rows={4}
                className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-sm font-medium">Token Symbol</label>
                <Input name="tokenSymbol" defaultValue={project.tokenSymbol} className="mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium">Token Name</label>
                <Input name="tokenName" defaultValue={project.tokenName} className="mt-1" />
              </div>
            </div>
            <div className="grid gap-4 sm:grid-cols-3">
              <div>
                <label className="block text-sm font-medium">Sale Rate</label>
                <Input name="saleRate" defaultValue={project.saleRate} className="mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium">Soft Cap</label>
                <Input name="softCap" defaultValue={project.softCap} className="mt-1" />
              </div>
              <div>
                <label className="block text-sm font-medium">Hard Cap</label>
                <Input name="hardCap" defaultValue={project.hardCap} className="mt-1" />
              </div>
            </div>
            <Button type="submit" disabled={updateMutation.isPending}>
              Save changes
            </Button>
          </form>
        </section>

        <section className="space-y-6">
          <div className="rounded-xl border border-border bg-card p-6">
            <h2 className="mb-4 text-lg font-semibold">Contract Deployment</h2>
            {project.contractAddress ? (
              <div className="space-y-2 text-sm">
                <p><span className="text-muted-foreground">Sale:</span> <code className="break-all">{project.contractAddress}</code></p>
                {project.tokenAddress && (
                  <p><span className="text-muted-foreground">Token:</span> <code className="break-all">{project.tokenAddress}</code></p>
                )}
                {deployment ? (
                  <p className="mt-2 text-muted-foreground">
                    Deployed via backend
                  </p>
                ) : null}
              </div>
            ) : (
              <p className="text-sm text-muted-foreground">
                No contracts linked. Deploy or relink below.
              </p>
            )}

            <div className="mt-6 space-y-6">
              <div>
                <h3 className="mb-2 text-sm font-medium">Deploy new contracts</h3>
                <p className="mb-3 text-xs text-muted-foreground">
                  Requires DEPLOYER_PRIVATE_KEY and RPC_URL
                </p>
                <div className="space-y-2">
                  <Input
                    placeholder="Token name"
                    value={deployForm.tokenName}
                    onChange={(e) => setDeployForm((f) => ({ ...f, tokenName: e.target.value }))}
                  />
                  <Input
                    placeholder="Token symbol"
                    value={deployForm.tokenSymbol}
                    onChange={(e) => setDeployForm((f) => ({ ...f, tokenSymbol: e.target.value }))}
                  />
                  <div className="grid grid-cols-3 gap-2">
                    <Input
                      placeholder="Rate"
                      value={deployForm.rate}
                      onChange={(e) => setDeployForm((f) => ({ ...f, rate: e.target.value }))}
                    />
                    <Input
                      placeholder="Soft cap"
                      value={deployForm.softCap}
                      onChange={(e) => setDeployForm((f) => ({ ...f, softCap: e.target.value }))}
                    />
                    <Input
                      placeholder="Hard cap"
                      value={deployForm.hardCap}
                      onChange={(e) => setDeployForm((f) => ({ ...f, hardCap: e.target.value }))}
                    />
                  </div>
                  <Button
                    onClick={() => deployMutation.mutate()}
                    disabled={deployMutation.isPending || !!project.contractAddress}
                  >
                    <Rocket className="mr-2 h-4 w-4" />
                    {deployMutation.isPending ? 'Deploying…' : 'Deploy'}
                  </Button>
                </div>
              </div>

              <div>
                <h3 className="mb-2 text-sm font-medium">Relink existing contracts</h3>
                <div className="space-y-2">
                  <Input
                    placeholder="Token address"
                    value={relinkForm.tokenAddress}
                    onChange={(e) => setRelinkForm((f) => ({ ...f, tokenAddress: e.target.value }))}
                  />
                  <Input
                    placeholder="Sale address"
                    value={relinkForm.saleAddress}
                    onChange={(e) => setRelinkForm((f) => ({ ...f, saleAddress: e.target.value }))}
                  />
                  <Button
                    variant="outline"
                    onClick={() => relinkMutation.mutate()}
                    disabled={relinkMutation.isPending || !relinkForm.tokenAddress || !relinkForm.saleAddress}
                  >
                    <Link2 className="mr-2 h-4 w-4" />
                    Relink
                  </Button>
                </div>
              </div>
            </div>
          </div>
        </section>
      </div>
    </PageContainer>
  );
}
