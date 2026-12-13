import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import { ProgressBar } from '@/shared/ui/progress-bar';
import type { TrailCareer } from '../interfaces/trail.interface';

export interface CareerSwitchCardProps {
  career: TrailCareer;
  onChoose: (careerId: string) => void;
}

export function CareerSwitchCard({ career, onChoose }: CareerSwitchCardProps) {
  const { t } = useTranslation('trail');
  const percent =
    career.totalStages === 0 ? 0 : (career.completedStages / career.totalStages) * 100;
  return (
    <Card padding="lg" className="gap-4">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="text-t2 font-extrabold">{career.name}</h2>
        {career.active ? <Chip tone="teal">{t('switch.current')}</Chip> : null}
      </div>
      <p className="text-lead text-ink-2">{career.summary}</p>
      <span className="text-sm text-muted">
        {t('switch.stages', { count: career.totalStages })}
      </span>
      {career.completedStages > 0 ? (
        <div className="flex flex-col gap-2">
          <span className="text-sm font-bold">
            {t('switch.progress', {
              done: career.completedStages,
              total: career.totalStages,
            })}
          </span>
          <ProgressBar value={percent} label={t('switch.progressLabel')} />
        </div>
      ) : null}
      {career.active ? null : (
        <div>
          <Button
            variant="secondary"
            onClick={() => {
              onChoose(career.id);
            }}
          >
            {t('switch.choose')}
          </Button>
        </div>
      )}
    </Card>
  );
}
