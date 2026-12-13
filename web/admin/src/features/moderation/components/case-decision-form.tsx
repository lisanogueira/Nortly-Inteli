import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import type { useCaseDecision } from '../hooks/use-case-decision';
import type { CaseAction } from '../interfaces/case.interface';

interface CaseDecisionFormProps {
  model: ReturnType<typeof useCaseDecision>;
  actions: CaseAction[];
}

export function CaseDecisionForm({ model, actions }: CaseDecisionFormProps) {
  const { t } = useTranslation('adminModeration');
  const { form } = model;
  const action = form.watch('action');
  return (
    <section className="flex flex-col gap-4 rounded-28 bg-surface p-6">
      <h2 className="text-t2 font-extrabold">{t('decision')}</h2>
      {model.failureKey ? (
        <p role="alert" className="rounded-20 bg-erro-tint p-4 text-erro-deep">
          {t(`failures.${model.failureKey}`)}
        </p>
      ) : null}
      <form
        noValidate
        className="flex flex-col gap-4"
        onSubmit={(event) => {
          void model.prepare(event);
        }}
      >
        <fieldset className="flex flex-col gap-3">
          <legend className="sr-only">{t('decision')}</legend>
          {actions.map((value) => (
            <label
              key={value}
              className="flex min-h-14 cursor-pointer items-center gap-3 rounded-16 bg-sunken p-4"
            >
              <input type="radio" value={value} {...form.register('action')} />
              <span>{t(`actions.${value}`)}</span>
            </label>
          ))}
        </fieldset>
        {action === 'suspend' ? (
          <label className="flex items-center gap-3">
            <input type="checkbox" {...form.register('removeContent')} />
            {t('removeContent')}
          </label>
        ) : null}
        <TextField
          label={t('reason')}
          hint={t('reasonHint')}
          {...form.register('reason')}
          error={form.formState.errors.reason ? t('reasonError') : undefined}
        />
        <Button type="submit" disabled={model.pending}>
          {t('apply')}
        </Button>
      </form>
      <Dialog
        open={model.confirming}
        title={t('confirmTitle')}
        description={t('confirmDescription')}
        onClose={() => {
          model.setConfirming(false);
        }}
      >
        <p className="font-bold">{t(`actions.${action}`)}</p>
        <p className="break-words text-ink-2">{form.watch('reason')}</p>
        <div className="flex flex-wrap gap-3">
          <Button
            variant="secondary"
            disabled={model.pending}
            onClick={() => {
              model.setConfirming(false);
            }}
          >
            {t('cancel')}
          </Button>
          <Button loading={model.pending} onClick={model.confirm}>
            {t('confirm')}
          </Button>
        </div>
      </Dialog>
    </section>
  );
}
