import type { SubmitEventHandler } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import type { CareerForm } from '../schemas/catalog.schema';

export function CareerDialog({
  open,
  onClose,
  form,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<CareerForm>;
  pending: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('newCareerTitle')}
      description={t('newCareerLead')}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label={t('careerName')}
          error={form.formState.errors.name ? t('careerNameHint') : undefined}
          {...form.register('name')}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button type="submit" loading={pending}>
            {t('createCareer')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
