import { useTranslation } from 'react-i18next';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Card } from '@/shared/ui/card';
import type { Session } from '../interfaces/project-lab.interface';
import { RoleName } from './role-name';

export function SessionHistory({ sessions }: { sessions: Session[] }) {
  const { t } = useTranslation('projectLab');
  return (
    <Card padding="lg" className={sessions.length === 0 ? 'hidden md:flex' : ''}>
      <h2 className="m-0 text-t3 font-extrabold">{t('history.title')}</h2>
      {sessions.length === 0 ? (
        <p className="m-0 text-body text-ink-2">{t('history.empty')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {sessions.map((session) => (
            <li key={session.id} className="flex items-center justify-between gap-3">
              <div className="flex flex-col">
                <span className="text-body font-bold">{session.challengeTitle}</span>
                <span className="text-sm text-ink-2">
                  {formatDateTime(session.createdAt)} · <RoleName role={session.role} />
                </span>
              </div>
              <span className="text-body font-extrabold">
                {t('history.total', { total: formatNumber(session.assessment.total) })}
              </span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
