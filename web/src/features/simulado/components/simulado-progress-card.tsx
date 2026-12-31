import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDate, formatNumber } from '@/shared/lib/format';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import type { AreaResult, AttemptSummary } from '../interfaces/simulado.interface';
import { useSimuladoProgress } from '../hooks/use-simulado-progress';

function ScoreBars({ attempts }: { attempts: AttemptSummary[] }) {
  const { t } = useTranslation('simulado');
  return (
    <ol className="m-0 flex list-none flex-col gap-2.5 p-0">
      {attempts.map((attempt, index) => {
        const score = attempt.score ?? 0;
        const previous = index > 0 ? attempts[index - 1]?.score : null;
        const delta = previous === null || previous === undefined ? null : score - previous;
        return (
          <li key={attempt.id} className="flex items-center gap-3">
            <span className="w-[72px] flex-none text-sm font-bold text-ink-2">
              {formatDate(attempt.startedAt)}
            </span>
            <span className="relative h-5 min-w-0 flex-1 overflow-hidden rounded-full bg-sunken">
              <span
                className="absolute inset-y-0 left-0 rounded-full bg-teal"
                style={{ width: `${String(Math.max(4, Math.min(100, score)))}%` }}
              />
            </span>
            <span className="w-[88px] flex-none text-right text-sm font-extrabold">
              {formatNumber(score)}
              {delta === null || delta === 0 ? null : (
                <span className={delta > 0 ? 'text-teal-deep' : 'text-erro-deep'}>
                  {' '}
                  {t('progress.delta', {
                    sign: delta > 0 ? '+' : '−',
                    value: formatNumber(Math.abs(delta)),
                  })}
                </span>
              )}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

function WeakAreas({ areas }: { areas: AreaResult[] }) {
  const { t } = useTranslation('simulado');
  if (areas.length === 0) return null;
  return (
    <div className="flex flex-col gap-2">
      <span className="text-body font-extrabold">{t('progress.weakTitle')}</span>
      <ul className="m-0 flex list-none flex-wrap gap-2 p-0">
        {areas.map((area) => (
          <li
            key={area.area}
            className="rounded-16 border-2 border-ink bg-surface px-3 py-1.5 text-sm font-bold"
          >
            {t('progress.areaRate', {
              area: t(`areas.${area.area}`),
              rate: formatNumber(Math.round((area.correct / area.total) * 100)),
            })}
          </li>
        ))}
      </ul>
    </div>
  );
}

export function SimuladoProgressCard() {
  const { t } = useTranslation('simulado');
  const { loading, attempts, weakAreas } = useSimuladoProgress();
  return (
    <Card padding="lg" className="min-w-0 flex-[1_1_100%] gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="m-0 text-t3 font-extrabold">{t('progress.title')}</h2>
        <Link to="/simulado" className={buttonVariants({ variant: 'secondary', size: 'sm' })}>
          {t(attempts.length === 0 ? 'progress.start' : 'progress.again')}
        </Link>
      </div>
      {loading ? null : attempts.length === 0 ? (
        <p className="m-0 text-body text-ink-2">{t('progress.empty')}</p>
      ) : (
        <>
          <ScoreBars attempts={attempts} />
          <WeakAreas areas={weakAreas} />
        </>
      )}
    </Card>
  );
}
