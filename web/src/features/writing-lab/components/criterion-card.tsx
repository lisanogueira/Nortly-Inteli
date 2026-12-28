import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import type { CriterionReview } from '../interfaces/writing-lab.interface';
import { LevelChip } from './level-chip';

export function CriterionCard({ criterion }: { criterion: CriterionReview }) {
  const { t } = useTranslation('writingLab');
  return (
    <Card tone="sunken" padding="sm">
      <div className="flex items-center justify-between gap-3">
        <h4 className="m-0 text-body font-extrabold">{t(`criteria.${criterion.key}`)}</h4>
        <LevelChip level={criterion.level} />
      </div>
      {criterion.observations.length === 0 ? (
        <p className="m-0 text-sm text-ink-2">
          {t(criterion.level === 'forte' ? 'review.noObservations' : 'review.noQuote')}
        </p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {criterion.observations.map((observation, index) => (
            <li key={`${observation.quote}-${String(index)}`} className="flex flex-col gap-1.5">
              <blockquote
                aria-label={t('review.quote')}
                className="m-0 rounded-16 bg-surface px-3 py-2 text-sm text-ink italic"
              >
                “{observation.quote}”
              </blockquote>
              <span className="text-sm text-ink">{observation.comment}</span>
              <span className="text-sm font-bold text-azul-deep">
                {t('review.question')}: {observation.question}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
