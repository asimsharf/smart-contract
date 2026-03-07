import { cn } from '@/lib/utils';
import type { ProjectStatus } from '@/types/project';
import type { TransactionStatus } from '@/types/transaction';

const projectStatusMap: Record<ProjectStatus, string> = {
  DRAFT: 'Draft',
  PUBLISHED: 'Published',
  ARCHIVED: 'Archived',
  ENDED: 'Ended',
};

const transactionStatusMap: Record<TransactionStatus, string> = {
  SUBMITTED: 'Submitted',
  PENDING: 'Pending',
  CONFIRMED: 'Confirmed',
  FAILED: 'Failed',
  REJECTED: 'Rejected',
};

const projectStatusVariant: Record<ProjectStatus, string> = {
  DRAFT: 'bg-muted text-muted-foreground',
  PUBLISHED: 'bg-green-500/15 text-green-600 dark:text-green-400',
  ARCHIVED: 'bg-muted text-muted-foreground',
  ENDED: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
};

const transactionStatusVariant: Record<TransactionStatus, string> = {
  SUBMITTED: 'bg-blue-500/15 text-blue-600 dark:text-blue-400',
  PENDING: 'bg-amber-500/15 text-amber-600 dark:text-amber-400',
  CONFIRMED: 'bg-green-500/15 text-green-600 dark:text-green-400',
  FAILED: 'bg-red-500/15 text-red-600 dark:text-red-400',
  REJECTED: 'bg-red-500/15 text-red-600 dark:text-red-400',
};

interface StatusBadgeProps {
  status: ProjectStatus | TransactionStatus;
  type: 'project' | 'transaction';
  className?: string;
}

export function StatusBadge({ status, type, className }: StatusBadgeProps) {
  const label =
    type === 'project'
      ? projectStatusMap[status as ProjectStatus]
      : transactionStatusMap[status as TransactionStatus];
  const variant =
    type === 'project'
      ? projectStatusVariant[status as ProjectStatus]
      : transactionStatusVariant[status as TransactionStatus];

  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        variant,
        className
      )}
    >
      {label}
    </span>
  );
}
