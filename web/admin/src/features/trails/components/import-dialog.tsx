import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import type { useDraftImport } from '../hooks/use-draft-import';

export function ImportDialog({ model }: { model: ReturnType<typeof useDraftImport> }) {
  const { t } = useTranslation('adminTrails');
  if (model.review)
    return (
      <Dialog
        open={model.open}
        onClose={model.cancelReview}
        title={t('importReviewTitle')}
        description={t('importReviewLead')}
      >
        <ul className="m-0 list-disc pl-5 text-sm">
          <li>{t('importReviewKept', { count: model.review.impact.kept })}</li>
          <li>{t('importReviewAdded', { count: model.review.impact.added })}</li>
          <li>{t('importReviewRemoved', { count: model.review.impact.removed })}</li>
        </ul>
        <div className="flex flex-wrap gap-3">
          <Button variant="danger" onClick={model.confirmReview}>
            {t('importReviewConfirm')}
          </Button>
          <Button variant="secondary" onClick={model.cancelReview}>
            {t('cancel')}
          </Button>
        </div>
      </Dialog>
    );
  return (
    <Dialog
      open={model.open}
      onClose={model.close}
      title={t('importTitle')}
      description={t('importLead')}
      className="w-[min(720px,calc(100vw-32px))]"
    >
      <div className="flex flex-wrap gap-2">
        <Button variant="secondary" size="sm" onClick={model.downloadTemplate}>
          {t('importDownloadTemplate')}
        </Button>
        <Button variant="secondary" size="sm" onClick={model.downloadDraft}>
          {t('importDownloadDraft')}
        </Button>
        <Button variant="white" size="sm" onClick={model.useTemplate}>
          {t('importUseTemplate')}
        </Button>
        <label className="inline-flex min-h-10 cursor-pointer items-center rounded-16 bg-surface px-4 text-sm font-bold">
          {t('importChooseFile')}
          <input
            type="file"
            accept="application/json,.json"
            className="sr-only"
            onChange={(event) => {
              const file = event.target.files?.[0];
              if (file) void model.loadFile(file);
              event.target.value = '';
            }}
          />
        </label>
      </div>
      <label className="flex flex-col gap-2 text-sm font-bold">
        {t('importJson')}
        <textarea
          value={model.text}
          onChange={(event) => {
            model.setText(event.target.value);
          }}
          rows={14}
          spellCheck={false}
          className="rounded-16 border-2 border-control bg-surface p-3 font-mono text-xs font-normal"
        />
      </label>
      {model.failure ? (
        <div role="alert" className="flex flex-col gap-1 rounded-16 bg-erro-tint p-4 text-sm">
          <strong className="text-erro-deep">{t(`importErrors.${model.failure.reason}`)}</strong>
          {model.failure.paths.length > 0 ? (
            <ul className="m-0 list-disc pl-5">
              {model.failure.paths.map((path) => (
                <li key={path}>{t('importPathInvalid', { path })}</li>
              ))}
            </ul>
          ) : null}
        </div>
      ) : null}
      <p className="text-sm text-muted">{t('importWarning')}</p>
      <div className="flex flex-wrap gap-3">
        <Button onClick={model.apply}>{t('importApply')}</Button>
        <Button variant="secondary" onClick={model.close}>
          {t('cancel')}
        </Button>
      </div>
    </Dialog>
  );
}
