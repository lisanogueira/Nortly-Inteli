import { Skeleton } from '@/shared/ui/skeleton';

export function PlanSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="flex flex-col gap-6 md:flex-row">
        <Skeleton className="h-[468px] flex-1 rounded-28" />
        <Skeleton className="h-[468px] flex-1 rounded-28" />
      </div>
      <Skeleton className="h-40 rounded-28" />
    </div>
  );
}
