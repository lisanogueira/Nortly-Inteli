import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { IconTile } from '@/shared/ui/icon-tile';

export interface RoomCompletedProps {
  minutes: number;
  others: number;
  missing: number;
  streakCounted: boolean;
  streakDays: number | null;
  leaving: boolean;
  onBack: () => void;
}

export function RoomCompleted({
  minutes,
  others,
  missing,
  streakCounted,
  streakDays,
  leaving,
  onBack,
}: RoomCompletedProps) {
  const { t } = useTranslation('community');
  return (
    <Card tone="violetTint" padding="lg" className="max-w-[640px] gap-4">
      <IconTile icon="users" tone="violet" size="lg" iconSize={30} />
      <h2 className="text-t1 font-extrabold">{t('room.completedTitle')}</h2>
      <p className="text-lead text-ink-2">
        {streakCounted
          ? t('room.completedCounted', { minutes, others })
          : t('room.completedPending', { minutes, others, missing })}
      </p>
      <div className="flex items-center gap-3.5 rounded-20 bg-surface px-4 py-3">
        <IconTile icon="flame" tone={streakCounted ? 'brasa' : 'sunken'} />
        <span className="flex flex-col">
          <span className="text-lab font-bold">
            {t('room.streakCard', { count: streakDays ?? 0 })}
          </span>
          <span className="text-sm text-muted">
            {streakCounted ? t('room.streakCardHint') : t('room.streakCardPending')}
          </span>
        </span>
      </div>
      <div className="flex flex-wrap gap-3 pt-1">
        <Button loading={leaving} onClick={onBack}>
          {t('room.backToRooms')}
        </Button>
        <Link to="/" className={buttonVariants({ variant: 'white' })}>
          {t('room.toTrail')}
        </Link>
      </div>
    </Card>
  );
}
