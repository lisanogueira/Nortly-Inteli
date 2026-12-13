import { cn } from '@/shared/lib/cn';
import { Icon } from './icon';

export interface FeatureListProps {
  items: string[];
  tone: 'free' | 'paid';
  className?: string;
}

export function FeatureList({ items, tone, className }: FeatureListProps) {
  return (
    <ul className={cn('m-0 mt-1.5 flex list-none flex-col gap-2.5 p-0', className)}>
      {items.map((item) => (
        <li key={item} className="flex min-w-0 items-start gap-2.5 text-lead text-ink">
          <Icon
            name="check"
            size={22}
            strokeWidth={2.8}
            className={cn(tone === 'free' ? 'text-teal-deep' : 'text-ink')}
          />
          <span className="min-w-0">{item}</span>
        </li>
      ))}
    </ul>
  );
}
