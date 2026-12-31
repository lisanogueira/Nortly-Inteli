import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { IconTile } from './icon-tile';
import type { IconName } from './icon-registry';

export interface ListRowContentProps {
  icon: IconName;
  title: ReactNode;
  description?: ReactNode;
  trailing?: ReactNode;
}

export function ListRowContent({ icon, title, description, trailing }: ListRowContentProps) {
  return (
    <>
      <IconTile icon={icon} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="text-lab font-bold">{title}</span>
        {description ? <span className="text-sm text-muted">{description}</span> : null}
      </span>
      {trailing}
    </>
  );
}

export const listRowClass =
  'flex min-h-16 items-center gap-3.5 border-b border-solid border-line py-2 text-ink no-underline last:border-b-0';

export interface ListRowProps extends ListRowContentProps {
  className?: string;
}

export function ListRow({ className, ...content }: ListRowProps) {
  return (
    <div className={cn(listRowClass, className)}>
      <ListRowContent {...content} />
    </div>
  );
}
