import { Skeleton } from '@/shared/ui/skeleton';

export function AlbumSkeleton() {
  return (
    <div className="flex flex-col gap-5" aria-busy="true">
      <Skeleton className="h-[132px] rounded-28" />
      <div className="flex gap-5">
        {Array.from({ length: 4 }, (_, section) => (
          <Skeleton key={section} className="h-[410px] flex-1 rounded-28" />
        ))}
      </div>
    </div>
  );
}
