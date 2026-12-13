import { Skeleton } from '@/shared/ui/skeleton';

export function CompletedSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-72 rounded-28" />
      <Skeleton className="h-[140px] rounded-28" />
      <div className="flex gap-5">
        <Skeleton className="h-[172px] flex-1 rounded-28" />
        <Skeleton className="h-[172px] flex-1 rounded-28" />
      </div>
    </div>
  );
}
