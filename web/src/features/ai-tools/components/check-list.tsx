import { cn } from '@/shared/lib/cn';
import { Icon } from '@/shared/ui/icon';

export interface CheckListProps {
  items: readonly string[];
  size?: 'md' | 'lg';
  className?: string;
}

export function CheckList({ items, size = 'md', className }: CheckListProps) {
  const large = size === 'lg';
  return (
    <ul className={cn('m-0 flex list-none flex-col p-0', large ? 'gap-4' : 'gap-2', className)}>
      {items.map((item) => (
        <li
          key={item}
          className={cn('flex items-center', large ? 'gap-3 text-lead' : 'gap-2.5 text-body')}
        >
          <Icon name="check" size={large ? 22 : 20} strokeWidth={2.8} className="text-azul-deep" />
          {item}
        </li>
      ))}
    </ul>
  );
}
