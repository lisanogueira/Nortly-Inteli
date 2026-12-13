import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import { StepUpDialog } from '@admin/features/auth';
import { confirmationWords, suspensionLimits } from '../schemas/user.schema';
import type { useUserActions } from '../hooks/use-user-actions';
import type { UserAction } from '../interfaces/user.interface';

interface UserActionFormProps {
  model: ReturnType<typeof useUserActions>;
  actions: UserAction[];
}

export function UserActionForm({ model, actions }: UserActionFormProps) {
  const { t } = useTranslation('adminUsers');
  const { form } = model;
  const action = form.watch('action');
  const word = action === 'ban' || action === 'delete' ? confirmationWords[action] : null;
  const typed = form.watch('confirmation');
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
          event.preventDefault();
          void model.prepare();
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
          <TextField
            label={t('days')}
            type="number"
            inputMode="numeric"
            min={suspensionLimits.min}
            max={suspensionLimits.max}
            {...form.register('days', { valueAsNumber: true })}
            error={form.formState.errors.days ? t('daysError') : undefined}
          />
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
        description={t(`confirmDescription.${action}`)}
        onClose={model.close}
      >
        <p className="font-bold">{t(`actions.${action}`)}</p>
        <p className="break-words text-ink-2">{form.watch('reason')}</p>
        <form
          noValidate
          className="flex flex-col gap-4"
          onSubmit={(event) => {
            void model.submit(event);
          }}
        >
          {word ? (
            <TextField
              label={t('typeToConfirm', { word })}
              autoComplete="off"
              {...form.register('confirmation')}
              error={
                form.formState.errors.confirmation ? t('confirmationError', { word }) : undefined
              }
            />
          ) : null}
          <div className="flex flex-wrap gap-3">
            <Button variant="secondary" disabled={model.pending} onClick={model.close}>
              {t('cancel')}
            </Button>
            <Button
              type="submit"
              variant={word ? 'danger' : 'primary'}
              loading={model.pending}
              disabled={word !== null && typed !== word}
            >
              {t('confirm')}
            </Button>
          </div>
        </form>
      </Dialog>
      <StepUpDialog model={model.stepUp} />
    </section>
  );
}
