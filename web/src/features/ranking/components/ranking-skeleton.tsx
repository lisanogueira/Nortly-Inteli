import { Skeleton } from '@/shared/ui/skeleton';

const placeholderRows = ['r1', 'r2', 'r3', 'r4'];

export function RankingSkeleton() {
  return (
    <div className="flex flex-col gap-6" aria-busy="true">
      <Skeleton className="h-[52px] w-80 rounded-22" />
      <div className="flex items-end gap-5">
        <Skeleton className="h-[210px] flex-1 rounded-28" />
        <Skeleton className="h-[260px] flex-1 rounded-28" />
        <Skeleton className="h-[210px] flex-1 rounded-28" />
      </div>
      <div className="flex flex-col gap-2.5 rounded-28 bg-surface px-7 py-5">
        {placeholderRows.map((key) => (
          <div key={key} className="flex min-h-16 items-center gap-3.5">
            <Skeleton className="h-4 w-[30px]" />
            <Skeleton className="size-12 rounded-16" />
            <Skeleton className="h-5 w-32" />
            <Skeleton className="ml-auto h-4 w-20" />
          </div>
        ))}
      </div>
    </div>
  );
}
