import { Skeleton } from '@/shared/ui/skeleton';

export function StageSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-40 rounded-28" />
      <div className="flex flex-col gap-6 xl:flex-row">
        <Skeleton className="h-[468px] rounded-28 xl:w-[430px]" />
        <Skeleton className="h-[468px] flex-1 rounded-28" />
      </div>
    </div>
  );
}
