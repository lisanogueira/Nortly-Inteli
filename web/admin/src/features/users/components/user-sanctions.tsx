import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { Chip } from '@/shared/ui/chip';
import { formatDate, formatDateTime } from '@/shared/lib/format';
import type { AdminUserDetail } from '../interfaces/user.interface';

export function UserSanctions({ item }: { item: AdminUserDetail }) {
  const { t } = useTranslation('adminUsers');
  return (
    <div className="grid gap-5 xl:grid-cols-2">
      <section className="flex flex-col gap-3 rounded-28 bg-surface p-6">
        <h2 className="text-t2 font-bold">{t('sanctions')}</h2>
        {item.sanctions.length === 0 ? (
          <p className="text-muted">{t('noSanctions')}</p>
        ) : (
          <ul className="flex flex-col gap-4">
            {item.sanctions.map((sanction) => (
              <li key={sanction.id} className="flex flex-col gap-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-bold">{t(`sanctionKinds.${sanction.kind}`)}</p>
                  {sanction.active ? <Chip tone="erro">{t('active')}</Chip> : null}
                </div>
                <p className="break-words text-ink-2">{sanction.reason}</p>
                <p className="text-sm text-muted">
                  {sanction.endsAt
                    ? t('period', {
                        start: formatDateTime(sanction.startsAt),
                        end: formatDateTime(sanction.endsAt),
                      })
                    : t('periodOpen', { start: formatDateTime(sanction.startsAt) })}
                </p>
                {sanction.liftedAt ? (
                  <p className="text-sm text-muted">
                    {t('liftedAt', { date: formatDateTime(sanction.liftedAt) })}
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        )}
      </section>
      <section className="flex flex-col gap-3 rounded-28 bg-surface p-6">
        <h2 className="text-t2 font-bold">{t('cases')}</h2>
        {item.cases.length === 0 ? (
          <p className="text-muted">{t('noCases')}</p>
        ) : (
          <ul className="flex flex-col gap-3">
            {item.cases.map((entry) => (
              <li key={entry.id} className="flex flex-wrap items-center justify-between gap-3">
                <span>
                  {t('caseLine', {
                    target: t(`targets.${entry.targetType}`, { defaultValue: entry.targetType }),
                    date: formatDate(entry.openedAt),
                  })}
                </span>
                <Link
                  to="/denuncias/$reportId"
                  params={{ reportId: entry.id }}
                  className="font-bold text-teal-deep underline"
                >
                  {t('openItem')}
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
