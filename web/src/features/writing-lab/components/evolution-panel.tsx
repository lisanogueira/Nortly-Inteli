import { useTranslation } from 'react-i18next';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { CriterionChange, EvolutionPoint } from '../interfaces/writing-lab.interface';

export interface EvolutionPanelProps {
  points: EvolutionPoint[];
  changes: CriterionChange[];
}

const toneByDirection = { melhorou: 'teal', piorou: 'erro', manteve: 'neutral' } as const;

export function EvolutionPanel({ points, changes }: EvolutionPanelProps) {
  const { t } = useTranslation('writingLab');
  const maxWords = Math.max(1, ...points.map((point) => point.wordCount));
  return (
    <Card padding="lg">
      <h2 className="m-0 text-t3 font-extrabold">{t('evolution.title')}</h2>
      {points.length > 0 ? (
        <ol className="m-0 flex list-none flex-col gap-2 p-0">
          {points.map((point) => (
            <li key={point.number} className="flex items-center gap-3 text-sm">
              <span className="w-8 font-bold">{`v${String(point.number)}`}</span>
              <span className="h-3 flex-1 rounded-full bg-sunken">
                <span
                  className="block h-3 rounded-full bg-teal"
                  style={{ width: `${String(Math.round((point.wordCount / maxWords) * 100))}%` }}
                />
              </span>
              <span className="w-28 text-right text-ink-2">
                {t('evolution.words', { count: point.wordCount })}
              </span>
            </li>
          ))}
        </ol>
      ) : null}
      {changes.length === 0 ? (
        <p className="m-0 text-sm text-ink-2">{t('evolution.empty')}</p>
      ) : (
        <div className="flex flex-wrap gap-2">
          {changes.map((change) => (
            <Chip key={change.key} tone={toneByDirection[change.direction]}>
              {t('evolution.change', {
                criterion: t(`criteria.${change.key}`),
                from: t(`levels.${change.from}`),
                to: t(`levels.${change.to}`),
              })}
            </Chip>
          ))}
        </div>
      )}
    </Card>
  );
}
