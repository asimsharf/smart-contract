'use client';

import { useState } from 'react';
import { useRouter } from 'next/navigation';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { createProject } from '@/lib/api/admin';
import { PageContainer } from '@/components/layout/page-container';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

export default function NewProjectPage() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const [form, setForm] = useState({
    title: '',
    description: '',
    shortDescription: '',
    tokenSymbol: '',
    tokenName: '',
    saleRate: '',
    softCap: '',
    hardCap: '',
    chainId: '31337',
  });
  const [error, setError] = useState<string | null>(null);

  const createMutation = useMutation({
    mutationFn: () =>
      createProject({
        title: form.title,
        description: form.description,
        shortDescription: form.shortDescription || undefined,
        tokenSymbol: form.tokenSymbol || undefined,
        tokenName: form.tokenName || undefined,
        saleRate: form.saleRate ? parseFloat(form.saleRate) : undefined,
        softCap: form.softCap ? parseFloat(form.softCap) : undefined,
        hardCap: form.hardCap ? parseFloat(form.hardCap) : undefined,
        chainId: parseInt(form.chainId, 10),
      }),
    onSuccess: (res) => {
      queryClient.invalidateQueries({ queryKey: ['admin-projects'] });
      router.push(`/admin/projects/${res.data.id}`);
    },
    onError: (err: Error) => setError(err.message),
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!form.title.trim() || !form.description.trim()) {
      setError('Title and description are required');
      return;
    }
    createMutation.mutate();
  };

  return (
    <PageContainer className="py-12">
      <h1 className="text-3xl font-bold tracking-tight">New Project</h1>
      <p className="mt-2 text-muted-foreground">
        Create a new token sale project
      </p>

      <form onSubmit={handleSubmit} className="mt-8 max-w-2xl space-y-6">
        <div>
          <label className="block text-sm font-medium">Title *</label>
          <Input
            value={form.title}
            onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
            required
            className="mt-1"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Description *</label>
          <textarea
            value={form.description}
            onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
            required
            rows={4}
            className="mt-1 w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
          />
        </div>
        <div>
          <label className="block text-sm font-medium">Short Description</label>
          <Input
            value={form.shortDescription}
            onChange={(e) => setForm((f) => ({ ...f, shortDescription: e.target.value }))}
            className="mt-1"
          />
        </div>
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className="block text-sm font-medium">Token Symbol</label>
            <Input
              value={form.tokenSymbol}
              onChange={(e) => setForm((f) => ({ ...f, tokenSymbol: e.target.value }))}
              placeholder="e.g. CLT"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Token Name</label>
            <Input
              value={form.tokenName}
              onChange={(e) => setForm((f) => ({ ...f, tokenName: e.target.value }))}
              placeholder="e.g. ChainLaunch Token"
              className="mt-1"
            />
          </div>
        </div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label className="block text-sm font-medium">Sale Rate (tokens/ETH)</label>
            <Input
              type="number"
              value={form.saleRate}
              onChange={(e) => setForm((f) => ({ ...f, saleRate: e.target.value }))}
              placeholder="1000"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Soft Cap (ETH)</label>
            <Input
              type="number"
              value={form.softCap}
              onChange={(e) => setForm((f) => ({ ...f, softCap: e.target.value }))}
              placeholder="1"
              className="mt-1"
            />
          </div>
          <div>
            <label className="block text-sm font-medium">Hard Cap (ETH)</label>
            <Input
              type="number"
              value={form.hardCap}
              onChange={(e) => setForm((f) => ({ ...f, hardCap: e.target.value }))}
              placeholder="100"
              className="mt-1"
            />
          </div>
        </div>
        <div>
          <label className="block text-sm font-medium">Chain ID</label>
          <Input
            value={form.chainId}
            onChange={(e) => setForm((f) => ({ ...f, chainId: e.target.value }))}
            className="mt-1"
          />
        </div>
        {error && <p className="text-sm text-destructive">{error}</p>}
        <div className="flex gap-4">
          <Button type="submit" disabled={createMutation.isPending}>
            {createMutation.isPending ? 'Creating…' : 'Create Project'}
          </Button>
          <Button
            type="button"
            variant="outline"
            onClick={() => router.back()}
          >
            Cancel
          </Button>
        </div>
      </form>
    </PageContainer>
  );
}
