import { cn } from '@/lib/utils';

interface LoadingSkeletonProps {
  className?: string;
}

export function LoadingSkeleton({ className }: LoadingSkeletonProps) {
  return (
    <div
      className={cn('animate-pulse rounded-lg bg-muted', className)}
      aria-hidden
    />
  );
}

export function ProjectCardSkeleton() {
  return (
    <div className="rounded-xl border border-border bg-card p-6 shadow-sm">
      <div className="mb-4 flex items-start justify-between gap-3">
        <LoadingSkeleton className="h-5 w-3/4" />
        <LoadingSkeleton className="h-5 w-16 rounded-full" />
      </div>
      <LoadingSkeleton className="mb-5 h-4 w-full" />
      <LoadingSkeleton className="mb-5 h-4 w-2/3" />
      <div className="flex gap-4">
        <LoadingSkeleton className="h-4 w-20" />
        <LoadingSkeleton className="h-4 w-24" />
      </div>
    </div>
  );
}

export function ProjectDetailSkeleton() {
  return (
    <div className="space-y-10">
      <div>
        <LoadingSkeleton className="mb-4 h-4 w-32" />
        <LoadingSkeleton className="mb-5 h-10 w-2/3" />
        <LoadingSkeleton className="h-5 w-full max-w-xl" />
      </div>
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <LoadingSkeleton className="h-48 w-full rounded-xl" />
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
            {[1, 2, 3, 4].map((i) => (
              <LoadingSkeleton key={i} className="h-24 rounded-xl" />
            ))}
          </div>
          <LoadingSkeleton className="h-32 w-full rounded-xl" />
        </div>
        <div className="space-y-6">
          <LoadingSkeleton className="h-48 w-full rounded-xl" />
          <LoadingSkeleton className="h-64 w-full rounded-xl" />
        </div>
      </div>
    </div>
  );
}
