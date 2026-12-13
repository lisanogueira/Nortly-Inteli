import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import type { useStepUp } from '../hooks/use-step-up';

export function StepUpDialog({ model }: { model: ReturnType<typeof useStepUp> }) {
  const { t } = useTranslation('adminAuth');
  return (
    <Dialog
      open={model.open}
      title={t('stepUp.title')}
      description={t('stepUp.lead')}
      onClose={model.cancel}
    >
      <form
        onSubmit={(event) => {
          void model.submit(event);
        }}
        noValidate
        className="flex flex-col gap-4"
      >
        <TextField
          label={t('login.code')}
          inputMode="numeric"
          autoComplete="one-time-code"
          maxLength={6}
          error={model.form.formState.errors.code ? t('login.invalid') : undefined}
          {...model.form.register('code')}
        />
        <Button type="submit" loading={model.pending}>
          {t('stepUp.confirm')}
        </Button>
        <Button variant="ghost" onClick={model.cancel}>
          {t('stepUp.cancel')}
        </Button>
      </form>
    </Dialog>
  );
}
