import { Link } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { formatDateTime } from '@/shared/lib/format';
import { Chip } from '@/shared/ui/chip';
import type { DraftView } from '../interfaces/draft.interface';

export function DraftList({ drafts }: { drafts: DraftView[] }) {
  const { t } = useTranslation('adminTrails');
  return (
    <ul className="m-0 flex list-none flex-col gap-3 p-0">
      {drafts.map((draft) => (
        <li
          key={draft.id}
          className="flex flex-wrap items-center justify-between gap-3 rounded-20 bg-sunken p-4"
        >
          <div className="flex flex-col gap-1">
            <strong>{t('draftRow', { version: draft.version })}</strong>
            <span className="text-sm text-muted">
              {t('draftUpdated', {
                name: draft.updatedBy.name ?? t('teamMember'),
                date: formatDateTime(draft.updatedAt),
              })}
            </span>
          </div>
          <Link
            to="/trilhas/rascunhos/$draftId"
            params={{ draftId: draft.id }}
            className="font-bold text-teal-deep"
          >
            {t('openEditor')}
          </Link>
          <Chip tone={draft.issues.length === 0 ? 'teal' : 'brasa'}>
            {draft.issues.length === 0
              ? t('draftReady')
              : t('draftIssues', { count: draft.issues.length })}
          </Chip>
        </li>
      ))}
    </ul>
  );
}
