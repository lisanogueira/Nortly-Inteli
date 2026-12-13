import { cn } from '@/shared/lib/cn';

const circumference = 2 * Math.PI * 100;

const ringClass = {
  brasa: 'stroke-brasa',
  teal: 'stroke-teal',
  azul: 'stroke-azul',
} as const;

export interface ScoreRingProps {
  score: number;
  caption: string;
  tone?: 'brasa' | 'teal' | 'azul';
  className?: string;
}

export function ScoreRing({ score, caption, tone = 'brasa', className }: ScoreRingProps) {
  const clamped = Math.min(100, Math.max(0, score));
  return (
    <div className={cn('relative size-60 flex-none self-center', className)}>
      <svg viewBox="0 0 240 240" width="240" height="240" aria-hidden="true">
        <circle cx="120" cy="120" r="100" fill="none" className="stroke-sunken" strokeWidth="16" />
        <circle
          cx="120"
          cy="120"
          r="100"
          fill="none"
          className={ringClass[tone]}
          strokeWidth="16"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - clamped / 100)}
          transform="rotate(-90 120 120)"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-1">
        <span className="font-display text-score font-extrabold tabular-nums">{clamped}</span>
        <span className="font-mono text-sm text-muted">{caption}</span>
      </div>
    </div>
  );
}
