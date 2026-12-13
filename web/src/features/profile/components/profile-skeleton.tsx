import { Skeleton } from '@/shared/ui/skeleton';

export function ProfileSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <div className="grid gap-5 lg:grid-cols-3">
        <Skeleton className="h-64 rounded-28 lg:col-span-2" />
        <Skeleton className="h-64 rounded-28" />
      </div>
      <div className="grid items-start gap-5 lg:grid-cols-2">
        <Skeleton className="h-56 rounded-28" />
        <Skeleton className="h-56 rounded-28" />
      </div>
      <Skeleton className="h-40 rounded-28" />
    </div>
  );
}
