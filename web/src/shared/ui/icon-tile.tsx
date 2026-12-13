import type { VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { iconTileVariants } from './icon-tile-variants';
import { Icon } from './icon';
import type { IconName } from './icon-registry';

export interface IconTileProps extends VariantProps<typeof iconTileVariants> {
  icon: IconName;
  iconSize?: number;
  className?: string;
}

export function IconTile({ icon, tone, size, iconSize = 22, className }: IconTileProps) {
  return (
    <span className={cn(iconTileVariants({ tone, size }), className)}>
      <Icon name={icon} size={iconSize} />
    </span>
  );
}
