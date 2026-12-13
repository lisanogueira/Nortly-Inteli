import { cn } from '@/shared/lib/cn';
import { Skeleton } from '@/shared/ui/skeleton';

export interface FeedSkeletonProps {
  rows?: number;
  height?: string;
}

export function FeedSkeleton({ rows = 3, height = 'h-44' }: FeedSkeletonProps) {
  return (
    <div className="flex flex-col gap-4" aria-busy="true">
      {Array.from({ length: rows }, (_, index) => (
        <Skeleton key={index} className={cn('rounded-28', height)} />
      ))}
    </div>
  );
}
