import { Skeleton } from '@/shared/ui/skeleton';

export function TrailSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-40 rounded-28" />
      <Skeleton className="h-[388px] rounded-28" />
    </div>
  );
}
