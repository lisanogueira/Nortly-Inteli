import { Skeleton } from '@/shared/ui/skeleton';

export function TaskSkeleton() {
  return (
    <div className="flex flex-col gap-[22px]" aria-busy="true">
      <Skeleton className="h-5 w-64 rounded-full" />
      <Skeleton className="h-12 w-full rounded-16" />
      <Skeleton className="h-[72px] rounded-22" />
      <Skeleton className="h-[72px] rounded-22" />
      <Skeleton className="h-[72px] rounded-22" />
    </div>
  );
}
