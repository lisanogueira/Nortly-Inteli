import { cn } from '@/shared/lib/cn';

export type ActivityLevel = 0 | 1 | 2 | 3;

const levelClass: Record<ActivityLevel, string> = {
  0: 'bg-sunken',
  1: 'bg-heat-1',
  2: 'bg-heat-2',
  3: 'bg-teal',
};

export interface ActivityGridProps {
  levels: readonly ActivityLevel[];
  label: string;
  className?: string;
}

export function ActivityGrid({ levels, label, className }: ActivityGridProps) {
  return (
    <div
      className={cn('grid w-60 grid-flow-col grid-cols-6 grid-rows-7 gap-1.5', className)}
      role="img"
      aria-label={label}
    >
      {levels.map((level, index) => (
        <i key={index} className={cn('block aspect-square rounded-6', levelClass[level])} />
      ))}
    </div>
  );
}
