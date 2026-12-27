import type { HTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';
import { cardVariants, type CardVariantProps } from './card-variants';

export interface CardProps extends HTMLAttributes<HTMLDivElement>, CardVariantProps {}

export function Card({ tone, padding, className, ...props }: CardProps) {
  return <div data-card="" className={cn(cardVariants({ tone, padding }), className)} {...props} />;
}
