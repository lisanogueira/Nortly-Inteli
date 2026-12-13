import { cn } from '@/shared/lib/cn';
import { brandIcons, isBrandIcon, lineIcons, type IconName } from './icon-registry';

export interface IconProps {
  name: IconName;
  size?: number;
  strokeWidth?: number;
  className?: string;
  label?: string;
}

export function Icon({ name, size = 22, strokeWidth = 2.25, className, label }: IconProps) {
  const a11y = {
    role: label ? 'img' : undefined,
    'aria-label': label,
    'aria-hidden': label ? undefined : true,
  };
  if (isBrandIcon(name)) {
    const Brand = brandIcons[name];
    return <Brand size={size} className={cn('flex-none', className)} {...a11y} />;
  }
  const Line = lineIcons[name];
  return (
    <Line size={size} strokeWidth={strokeWidth} className={cn('flex-none', className)} {...a11y} />
  );
}
