import { cn } from '@/shared/lib/cn';

const toneClass = {
  teal: 'bg-teal',
  ink: 'bg-ink',
  brasa: 'bg-brasa',
  violet: 'bg-violet',
  azul: 'bg-azul',
} as const;

const trackClass = {
  sunken: 'bg-sunken',
  white: 'bg-surface',
  tint: 'bg-white/55',
} as const;

export interface ProgressBarProps {
  value: number;
  label: string;
  tone?: keyof typeof toneClass;
  track?: keyof typeof trackClass;
  className?: string;
}

export function ProgressBar({
  value,
  label,
  tone = 'teal',
  track = 'sunken',
  className,
}: ProgressBarProps) {
  const clamped = Math.min(100, Math.max(0, Math.round(value)));
  return (
    <div
      className={cn('h-3 flex-none rounded-6', trackClass[track], className)}
      role="progressbar"
      aria-label={label}
      aria-valuenow={clamped}
      aria-valuemin={0}
      aria-valuemax={100}
    >
      <i
        className={cn('block h-3 origin-left animate-fill rounded-6', toneClass[tone])}
        style={{ width: `${clamped}%` }}
      />
    </div>
  );
}
