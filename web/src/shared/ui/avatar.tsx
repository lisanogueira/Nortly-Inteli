import type { VariantProps } from 'class-variance-authority';
import { cn } from '@/shared/lib/cn';
import { avatarVariants } from './avatar-variants';

export interface AvatarProps extends VariantProps<typeof avatarVariants> {
  name: string;
  src?: string | null;
  className?: string;
}

export function Avatar({ name, src, size, tone, className }: AvatarProps) {
  if (src) {
    return (
      <img
        src={src}
        alt=""
        aria-hidden="true"
        className={cn(avatarVariants({ size, tone }), 'object-cover', className)}
      />
    );
  }
  return (
    <span className={cn(avatarVariants({ size, tone }), className)} aria-hidden="true">
      {name.trim().charAt(0).toUpperCase()}
    </span>
  );
}
