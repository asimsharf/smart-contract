import type { Project } from '@/types/project';
import { cn } from '@/lib/utils';
import { Calendar } from 'lucide-react';

interface ProjectTimelineProps {
  project: Project;
  className?: string;
}

export function ProjectTimeline({ project, className }: ProjectTimelineProps) {
  const startDate = project.startDate ? new Date(project.startDate) : null;
  const endDate = project.endDate ? new Date(project.endDate) : null;
  const now = new Date();

  if (!startDate && !endDate) return null;

  return (
    <div className={cn('rounded-xl border border-border bg-card p-6 shadow-sm', className)}>
      <h3 className="mb-5 flex items-center gap-2 font-semibold">
        <Calendar className="h-5 w-5 text-muted-foreground" />
        Sale Timeline
      </h3>
      <div className="relative space-y-0">
        {startDate ? (
          <TimelineItem
            label="Start"
            date={startDate}
            isPast={now >= startDate}
            isLast={!endDate}
          />
        ) : null}
        {endDate ? (
          <TimelineItem
            label="End"
            date={endDate}
            isPast={now >= endDate}
            isLast
          />
        ) : null}
      </div>
    </div>
  );
}

function TimelineItem({
  label,
  date,
  isPast,
  isLast,
}: {
  label: string;
  date: Date;
  isPast: boolean;
  isLast?: boolean;
}) {
  return (
    <div className="relative flex items-center gap-4 pb-6 last:pb-0">
      {!isLast && (
        <div className="absolute left-[11px] top-8 h-full w-px bg-border" />
      )}
      <div
        className={cn(
          'flex h-6 w-6 shrink-0 items-center justify-center rounded-full border-2',
          isPast ? 'border-muted-foreground/50 bg-muted' : 'border-primary bg-primary/10'
        )}
      />
      <div className="flex flex-1 items-center justify-between gap-4">
        <span className="text-sm font-medium text-muted-foreground">{label}</span>
        <span
          className={cn(
            'text-sm font-medium',
            isPast ? 'text-muted-foreground' : 'text-foreground'
          )}
        >
          {date.toLocaleDateString(undefined, {
            year: 'numeric',
            month: 'short',
            day: 'numeric',
          })}
          {isPast && (
            <span className="ml-2 rounded-full bg-muted px-2 py-0.5 text-xs">Ended</span>
          )}
        </span>
      </div>
    </div>
  );
}
