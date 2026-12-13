import { cn } from '@/shared/lib/cn';

export interface SkeletonProps {
  className?: string;
}

export function Skeleton({ className }: SkeletonProps) {
  return (
    <div aria-hidden="true" className={cn('animate-shimmer rounded-10 bg-skeleton', className)} />
  );
}
