import type { SubmitEventHandler } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import { locateIssue } from '../domain/publish-issues';
import type { DraftIssue } from '../interfaces/draft.interface';
import type { PublishForm } from '../schemas/draft.schema';

export function PublishDialog({
  open,
  onClose,
  form,
  issues,
  failureKey,
  dirty,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<PublishForm>;
  issues: DraftIssue[];
  failureKey: string | null;
  dirty: boolean;
  pending: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Dialog open={open} onClose={onClose} title={t('publishTitle')} description={t('publishLead')}>
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        {dirty ? (
          <p role="alert" className="rounded-16 bg-brasa-tint p-4 text-brasa-deep">
            {t('publishDirty')}
          </p>
        ) : null}
        {issues.length > 0 ? (
          <div
            role="alert"
            className="flex flex-col gap-2 rounded-16 bg-erro-tint p-4 text-erro-deep"
          >
            <strong>{t('publishBlocked')}</strong>
            <ul className="m-0 flex list-disc flex-col gap-1 pl-5">
              {issues.map((issue, index) => {
                const place = locateIssue(issue.path);
                return (
                  <li key={`${issue.path.join('.')}-${issue.code}-${index}`}>
                    {place.stage === null
                      ? t('issueGeneral')
                      : place.task === null
                        ? t('issuePlace', { stage: place.stage + 1 })
                        : t('issuePlaceTask', { stage: place.stage + 1, task: place.task + 1 })}
                    {': '}
                    {t(`issues.${issue.code}`, { defaultValue: issue.message })}
                  </li>
                );
              })}
            </ul>
          </div>
        ) : null}
        {failureKey && failureKey !== 'draft_not_publishable' ? (
          <p role="alert" className="rounded-16 bg-erro-tint p-4 text-erro-deep">
            {t(`failures.${failureKey}`)}
          </p>
        ) : null}
        <TextField
          label={t('publishNote')}
          error={form.formState.errors.note ? t('publishNoteHint') : undefined}
          {...form.register('note')}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button type="submit" disabled={dirty} loading={pending}>
            {t('publish')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
