import type { VariantProps } from 'class-variance-authority';
import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { chipVariants } from './chip-variants';
import { Icon } from './icon';
import type { IconName } from './icon-registry';

export interface ChipProps extends VariantProps<typeof chipVariants> {
  icon?: IconName;
  children: ReactNode;
  className?: string;
}

export function Chip({ tone, icon, children, className }: ChipProps) {
  return (
    <span className={cn(chipVariants({ tone }), className)}>
      {icon ? <Icon name={icon} size={14} strokeWidth={2.6} /> : null}
      {children}
    </span>
  );
}
