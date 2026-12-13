import { Skeleton } from '@/shared/ui/skeleton';

export function HubSkeleton() {
  return (
    <div className="grid gap-6 md:grid-cols-2">
      <Skeleton className="h-[486px] rounded-28" />
      <Skeleton className="h-[486px] rounded-28" />
    </div>
  );
}
