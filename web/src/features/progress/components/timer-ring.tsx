import { cn } from '@/shared/lib/cn';
import { formatClock } from '@/shared/lib/format';

const size = 320;
const radius = 150;
const circumference = 2 * Math.PI * radius;

export interface TimerRingProps {
  seconds: number;
  ratio: number | null;
  caption: string;
  label: string;
  dimmed?: boolean;
}

export function TimerRing({ seconds, ratio, caption, label, dimmed = false }: TimerRingProps) {
  const clamped = ratio === null ? 0 : Math.min(1, Math.max(0, ratio));
  const center = size / 2;
  return (
    <div
      role="timer"
      aria-label={label}
      className={cn('relative size-[320px] flex-none self-center', dimmed && 'opacity-70')}
    >
      <svg viewBox={`0 0 ${size} ${size}`} width={size} height={size} aria-hidden="true">
        <circle
          cx={center}
          cy={center}
          r={radius}
          fill="none"
          className="stroke-sunken"
          strokeWidth="20"
        />
        {
          <circle
            cx={center}
            cy={center}
            r={radius}
            fill="none"
            className={cn(
              'transition-[stroke-dashoffset] duration-300',
              dimmed ? 'stroke-control' : 'stroke-teal',
            )}
            strokeWidth="20"
            strokeLinecap="round"
            strokeDasharray={ratio === null ? `0 ${circumference}` : circumference}
            strokeDashoffset={ratio === null ? 0 : circumference * (1 - clamped)}
            transform={`rotate(-90 ${center} ${center})`}
          />
        }
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center gap-0">
        <span className="text-kick font-semibold text-ink-2">{caption}</span>
        <span className="font-display text-giant font-extrabold tabular-nums">
          {formatClock(seconds)}
        </span>
      </div>
    </div>
  );
}
