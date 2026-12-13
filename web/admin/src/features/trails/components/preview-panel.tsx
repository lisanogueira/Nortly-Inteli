import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { formatXp } from '@/shared/lib/format';
import type { CareerPreview } from '../interfaces/draft.interface';

export function PreviewPanel({
  open,
  onClose,
  loading,
  failed,
  dirty,
  preview,
}: {
  open: boolean;
  onClose: () => void;
  loading: boolean;
  failed: boolean;
  dirty: boolean;
  preview: CareerPreview | undefined;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('previewTitle')}
      description={dirty ? t('previewDirty') : t('previewLead')}
      className="w-[min(880px,calc(100vw-32px))]"
    >
      <div className="flex max-h-[60vh] flex-col gap-4 overflow-y-auto">
        {loading ? <p role="status">{t('loading')}</p> : null}
        {failed ? <p role="alert">{t('previewFailed')}</p> : null}
        {preview ? <p className="text-ink-2">{preview.summary}</p> : null}
        {preview?.stages.map((stage) => (
          <section key={stage.number} className="rounded-20 bg-sunken p-4">
            <h3 className="text-t3 font-bold">
              {t('previewStage', { number: stage.number, title: stage.title })}
            </h3>
            <p className="text-ink-2">{stage.description}</p>
            {stage.tasks.map((task) => (
              <div key={task.number} className="mt-3 flex flex-col gap-2 rounded-16 bg-surface p-4">
                <p className="font-bold">
                  {t('previewTask', { number: task.number, title: task.title })}
                </p>
                {task.xp !== null ? (
                  <p className="text-sm text-muted">{formatXp(task.xp)}</p>
                ) : null}
                {task.reading.map((paragraph, index) => (
                  <p key={index}>{paragraph}</p>
                ))}
                {task.questions.map((question, index) => (
                  <div key={index} className="flex flex-col gap-1">
                    <p className="font-bold">{question.prompt}</p>
                    <ul className="m-0 list-disc pl-6">
                      {question.options.map((option, optionIndex) => (
                        <li key={optionIndex}>{option}</li>
                      ))}
                    </ul>
                    {question.explanation ? (
                      <p className="text-sm text-muted">{question.explanation}</p>
                    ) : null}
                  </div>
                ))}
              </div>
            ))}
          </section>
        ))}
      </div>
      <Button variant="secondary" onClick={onClose}>
        {t('close')}
      </Button>
    </Dialog>
  );
}
