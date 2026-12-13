import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Button } from './button';
import { IconTile } from './icon-tile';
import type { IconName } from './icon-registry';

export interface StatePanelProps {
  icon: IconName;
  tone?: 'sunken' | 'erroTint' | 'teal' | 'violetTint' | 'brasaTint' | 'azulTint';
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
  children?: ReactNode;
  className?: string;
}

export function StatePanel({
  icon,
  tone = 'sunken',
  title,
  description,
  actionLabel,
  onAction,
  children,
  className,
}: StatePanelProps) {
  return (
    <div
      role={tone === 'erroTint' ? 'alert' : 'status'}
      className={cn('flex flex-col items-start gap-4 rounded-28 bg-surface p-8', className)}
    >
      <IconTile icon={icon} tone={tone} size="lg" iconSize={28} />
      <h2 className="text-t2 font-extrabold">{title}</h2>
      <p className="text-lead text-ink-2">{description}</p>
      {actionLabel && onAction ? (
        <Button variant="secondary" onClick={onAction}>
          {actionLabel}
        </Button>
      ) : null}
      {children}
    </div>
  );
}
