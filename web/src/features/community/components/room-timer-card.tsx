import { useTranslation } from 'react-i18next';
import { formatClock } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';

const radius = 160;
const circumference = 2 * Math.PI * radius;

export interface RoomTimerCardProps {
  title: string;
  remainingSeconds: number;
  focusPercent: number;
  streakMinutes: number;
  streakCounted: boolean;
  focusMinutes: number;
}

export function RoomTimerCard({
  title,
  remainingSeconds,
  focusPercent,
  streakMinutes,
  streakCounted,
  focusMinutes,
}: RoomTimerCardProps) {
  const { t } = useTranslation('community');
  const clamped = Math.min(100, Math.max(0, focusPercent));
  return (
    <Card className="min-w-0 flex-[1.3] items-center justify-center gap-5">
      <h2 className="text-t2 font-extrabold">{title}</h2>
      <div className="relative size-[360px] max-w-full">
        <svg viewBox="0 0 360 360" width="360" height="360" aria-hidden="true">
          <circle
            cx="180"
            cy="180"
            r={radius}
            fill="none"
            className="stroke-sunken"
            strokeWidth="20"
          />
          <circle
            cx="180"
            cy="180"
            r={radius}
            fill="none"
            className="stroke-teal"
            strokeWidth="20"
            strokeLinecap="round"
            strokeDasharray={circumference}
            strokeDashoffset={circumference * (1 - clamped / 100)}
            transform="rotate(-90 180 180)"
          />
        </svg>
        <div className="absolute inset-0 flex flex-col items-center justify-center">
          <span className="text-kick font-semibold text-muted">{t('room.focusLeft')}</span>
          <span
            role="timer"
            aria-label={t('room.timerLabel')}
            className="font-display text-giant font-extrabold tabular-nums"
          >
            {formatClock(remainingSeconds)}
          </span>
        </div>
      </div>
      {streakCounted ? (
        <Chip tone="teal" icon="check">
          {t('room.streakDone')}
        </Chip>
      ) : (
        <Chip tone="brasa">{t('room.commitRule', { minutes: streakMinutes })}</Chip>
      )}
      <span className="text-sm text-muted">
        {streakCounted
          ? t('room.focusInfo', { minutes: focusMinutes })
          : t('room.streakRule', { minutes: streakMinutes })}
      </span>
    </Card>
  );
}
