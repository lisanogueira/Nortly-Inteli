import { LoaderCircle } from 'lucide-react';
import { cn } from '@/shared/lib/cn';

export interface SpinnerProps {
  size?: number;
  className?: string;
}

export function Spinner({ size = 20, className }: SpinnerProps) {
  return (
    <LoaderCircle
      size={size}
      strokeWidth={2.6}
      aria-hidden="true"
      className={cn('flex-none animate-spin', className)}
    />
  );
}
