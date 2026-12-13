import { useTranslation } from 'react-i18next';
import { formatDateTime, formatNumber } from '@/shared/lib/format';
import { Button } from '@/shared/ui/button';
import { Card } from '@/shared/ui/card';
import { Chip } from '@/shared/ui/chip';
import type { RevisionItem } from '../interfaces/catalog.interface';

export function RevisionsPanel({
  revisions,
  restoring,
  onRestore,
}: {
  revisions: RevisionItem[];
  restoring: boolean;
  onRestore: (revisionId: string) => void;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Card className="flex flex-col gap-4">
      <h2 className="text-t2 font-extrabold">{t('revisions')}</h2>
      <p className="text-ink-2">{t('revisionsLead')}</p>
      {revisions.length === 0 ? (
        <p className="text-ink-2">{t('noRevision')}</p>
      ) : (
        <ul className="m-0 flex list-none flex-col gap-3 p-0">
          {revisions.map((revision) => (
            <li
              key={revision.id}
              className="flex flex-wrap items-center justify-between gap-3 rounded-20 bg-sunken p-4"
            >
              <div className="flex flex-col gap-1">
                <strong>{t('revisionNumber', { number: revision.number })}</strong>
                <span className="text-sm text-muted">
                  {t('publishedByOn', {
                    name: revision.publishedBy?.name ?? t('teamMember'),
                    date: formatDateTime(revision.publishedAt),
                  })}
                </span>
                <span className="text-sm text-muted">
                  {t('enrolledOnRevision', { count: formatNumber(revision.enrolledCount) })}
                </span>
              </div>
              <div className="flex items-center gap-3">
                {revision.current ? null : (
                  <Button
                    variant="secondary"
                    size="sm"
                    loading={restoring}
                    onClick={() => {
                      onRestore(revision.id);
                    }}
                  >
                    {t('restore')}
                  </Button>
                )}
                <Chip tone={revision.current ? 'teal' : 'neutral'}>
                  {t(revision.current ? 'revisionCurrent' : 'revisionSuperseded')}
                </Chip>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}
