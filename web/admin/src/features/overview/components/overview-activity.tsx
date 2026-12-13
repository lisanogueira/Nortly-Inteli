import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatRelativeTime } from '@/shared/lib/format';
import { useAuditActionLabel } from '@admin/shared/lib/use-audit-action-label';
import type { OverviewActivity as Activity } from '../interfaces/overview.interface';

interface OverviewActivityProps {
  activity: Activity[];
  showAuditLink: boolean;
}

export function OverviewActivity({ activity, showAuditLink }: OverviewActivityProps) {
  const { t } = useTranslation('adminOverview');
  const actionLabel = useAuditActionLabel();
  return (
    <section className="flex flex-col gap-5 rounded-28 bg-surface p-7">
      <h2 className="text-t3 font-bold">{t('activity')}</h2>
      {activity.length === 0 ? <p className="text-muted">{t('noActivity')}</p> : null}
      {activity.map((item) => (
        <div key={item.id}>
          <strong className="break-words">{actionLabel(item.action)}</strong>
          <p className="text-sm text-muted">
            {item.actorName ?? t('system')} · {formatRelativeTime(item.at)}
          </p>
        </div>
      ))}
      {showAuditLink ? (
        <Link className="font-bold text-teal-deep" to="/equipe">
          {t('audit')}
        </Link>
      ) : null}
    </section>
  );
}
