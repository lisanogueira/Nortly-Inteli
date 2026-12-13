import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format';
import type { CaseDecisionEntry } from '../interfaces/case.interface';

const knownActions = new Set(['ignore', 'remove', 'suspend', 'undo']);

export function CaseHistory({ decisions }: { decisions: CaseDecisionEntry[] }) {
  const { t } = useTranslation('adminModeration');
  return (
    <section className="flex flex-col gap-3 rounded-28 bg-surface p-6">
      <h2 className="text-t2 font-bold">{t('history')}</h2>
      {decisions.length === 0 ? (
        <p className="text-muted">{t('noHistory')}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {decisions.map((entry) => (
            <li key={entry.id} className="flex flex-col gap-1">
              <p className="font-bold">
                {t(`actionLabels.${knownActions.has(entry.action) ? entry.action : 'other'}`)}
              </p>
              <p className="break-words text-ink-2">{entry.reason}</p>
              <p className="text-sm text-muted">
                {t('decidedBy', {
                  name: entry.actor.name,
                  date: formatDateTime(entry.decidedAt),
                })}
              </p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
