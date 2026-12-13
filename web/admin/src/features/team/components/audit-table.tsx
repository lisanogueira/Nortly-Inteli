import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format';
import { useAuditTargetLabel } from '@admin/shared/lib/use-audit-target-label';
import { useAuditActionLabel } from '@admin/shared/lib/use-audit-action-label';
import type { AuditEventView } from '../interfaces/audit.interface';

const auditColumns = ['when', 'who', 'action', 'target', 'reason'] as const;

export function AuditTable({ events }: { events: AuditEventView[] }) {
  const { t } = useTranslation('adminTeam');
  const actionLabel = useAuditActionLabel();
  const targetLabel = useAuditTargetLabel();
  return (
    <div className="overflow-x-auto rounded-28 bg-surface">
      <table className="w-full text-left text-sm">
        <caption className="sr-only">{t('audit')}</caption>
        <thead className="bg-sunken">
          <tr>
            {auditColumns.map((key) => (
              <th className="px-5 py-4" key={key}>
                {t(key)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {events.map((event) => (
            <tr key={event.id} className="border-t border-line align-top">
              <td className="px-5 py-5 whitespace-nowrap">
                <time dateTime={event.at}>{formatDateTime(event.at)}</time>
              </td>
              <td className="px-5 py-5">{event.actor?.name ?? t('system')}</td>
              <td className="px-5 py-5 font-bold">{actionLabel(event.action)}</td>
              <td className="px-5 py-5">
                {event.target.label ?? `${targetLabel(event.target.type)} · ${event.target.id}`}
              </td>
              <td className="px-5 py-5">
                {event.reason ?? '—'}
                {event.before || event.after ? (
                  <details className="mt-2">
                    <summary className="cursor-pointer text-teal-deep">{t('changes')}</summary>
                    <pre className="mt-2 text-xs break-words whitespace-pre-wrap">
                      {JSON.stringify({ before: event.before, after: event.after }, null, 2)}
                    </pre>
                  </details>
                ) : null}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
