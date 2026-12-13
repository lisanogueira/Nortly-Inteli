import type { SubmitEventHandler } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { TextField } from '@/shared/ui/text-field';
import type { UnpublishForm } from '../schemas/catalog.schema';

export function UnpublishDialog({
  open,
  onClose,
  form,
  pending,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  form: UseFormReturn<UnpublishForm>;
  pending: boolean;
  onSubmit: SubmitEventHandler<HTMLFormElement>;
}) {
  const { t } = useTranslation('adminTrails');
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={t('unpublishTitle')}
      description={t('unpublishLead')}
    >
      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-5">
        <TextField
          label={t('unpublishReason')}
          error={form.formState.errors.reason ? t('unpublishReasonHint') : undefined}
          {...form.register('reason')}
        />
        <div className="flex flex-wrap gap-3">
          <Button variant="secondary" onClick={onClose}>
            {t('cancel')}
          </Button>
          <Button variant="danger" type="submit" loading={pending}>
            {t('unpublish')}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
