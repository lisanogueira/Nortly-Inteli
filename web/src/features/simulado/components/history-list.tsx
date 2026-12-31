import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { buttonVariants } from '@/shared/ui/button-variants';
import { Card } from '@/shared/ui/card';
import type { AttemptSummary } from '../interfaces/simulado.interface';

export function HistoryList({ attempts }: { attempts: AttemptSummary[] }) {
  const { t } = useTranslation('simulado');
  return (
    <Card padding="lg" className={attempts.length === 0 ? 'hidden md:flex' : ''}>
      <h2 className="m-0 text-t3 font-extrabold">{t('history.title')}</h2>
      {attempts.length === 0 ? (
        <p className="m-0 text-body text-ink-2">{t('history.empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-2 p-0">
          {attempts.map((attempt) => (
            <li key={attempt.id} className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-body font-bold">{formatDateTime(attempt.startedAt)}</span>
                <span className="text-sm text-ink-2">
                  {attempt.score === null
                    ? t('history.running')
                    : t('history.score', { score: formatNumber(attempt.score) })}
                </span>
              </div>
              <Link
                to="/simulado/$attemptId"
                params={{ attemptId: attempt.id }}
                className={buttonVariants({ variant: 'secondary', size: 'sm' })}
              >
                {t(attempt.score === null ? 'history.continue' : 'history.open')}
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
