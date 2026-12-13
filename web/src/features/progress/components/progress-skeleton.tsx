import { Skeleton } from '@/shared/ui/skeleton';

export function ProgressSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex gap-5">
        <Skeleton className="h-[184px] flex-[1.4] rounded-28" />
        <Skeleton className="h-[184px] flex-1 rounded-28" />
        <Skeleton className="h-[184px] flex-1 rounded-28" />
      </div>
      <div className="flex gap-5">
        <Skeleton className="h-[240px] flex-[1.2] rounded-28" />
        <Skeleton className="h-[240px] flex-1 rounded-28" />
      </div>
      <div className="flex gap-5">
        <Skeleton className="h-[455px] flex-[1.2] rounded-28" />
        <Skeleton className="h-[369px] flex-1 rounded-28" />
      </div>
    </div>
  );
}
