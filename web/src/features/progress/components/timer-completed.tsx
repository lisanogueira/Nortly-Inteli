import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { IconTile } from '@/shared/ui/icon-tile';
import type { TimerCompletion } from '../interfaces/progress.interface';

export interface TimerCompletedProps {
  minutes: number;
  result: TimerCompletion;
  onAgain: () => void;
}

export function TimerCompleted({ minutes, result, onAgain }: TimerCompletedProps) {
  const { t } = useTranslation('progress');
  return (
    <div className="flex w-full flex-col gap-5" role="status">
      <IconTile icon="check" tone="teal" size="lg" iconSize={30} className="shadow-ledge-teal" />
      <h2 className="text-t1 font-extrabold tracking-[-0.02em]">
        {t('studyTimer.doneTitle', { minutes })}
      </h2>
      <p className="text-lead text-ink-2">
        {result.streakCounted ? t('studyTimer.doneBody') : t('studyTimer.doneBodyKept')}
      </p>
      <Card tone="sunken" padding="sm" className="flex-row items-center gap-3.5">
        <IconTile icon="flame" tone="brasa" />
        <span className="flex min-w-0 flex-1 flex-col">
          <span className="text-lab font-bold">
            {t('studyTimer.doneStreak', { count: result.streakDays })}
          </span>
          <span className="text-sm text-muted">
            {result.streakCounted
              ? t('studyTimer.doneStreakHint')
              : t('studyTimer.doneStreakKeptHint')}
          </span>
        </span>
      </Card>
      <div className="flex flex-wrap gap-2">
        {result.bonusXp > 0 ? (
          <Chip tone="brasa" icon="gift">
            {t('studyTimer.bonus', { xp: result.bonusXp })}
          </Chip>
        ) : null}
        <Chip icon="info">{t('studyTimer.noXp')}</Chip>
      </div>
      <div className="flex flex-col gap-3">
        <Link to="/progresso" className={buttonVariants({ block: true })}>
          {t('studyTimer.back')}
        </Link>
        <Button variant="ghost" block onClick={onAgain}>
          {t('studyTimer.again', { minutes })}
        </Button>
      </div>
    </div>
  );
}
