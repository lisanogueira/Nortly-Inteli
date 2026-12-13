import type { BaseSyntheticEvent } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { IconTile } from '@/shared/ui/icon-tile';
import { TextField } from '@/shared/ui/text-field';
import type { DeleteAccountInput } from '../interfaces/account.interface';

export interface DeleteAccountDialogProps {
  open: boolean;
  form: UseFormReturn<DeleteAccountInput>;
  confirmed: boolean;
  deleting: boolean;
  onSubmit: (event?: BaseSyntheticEvent) => void;
  onClose: () => void;
}

export function DeleteAccountDialog({
  open,
  form,
  confirmed,
  deleting,
  onSubmit,
  onClose,
}: DeleteAccountDialogProps) {
  const { t } = useTranslation('profile');
  const { errors } = form.formState;
  return (
    <Dialog open={open} title={t('privacy.deleteDialog.title')} onClose={onClose}>
      <IconTile icon="trash" tone="erroTint" className="order-first" />
      <p className="text-lead text-ink-2">{t('privacy.deleteDialog.body')}</p>
      <p className="text-sm text-muted">{t('privacy.deleteDialog.timing')}</p>
      <p className="text-sm text-muted">{t('privacy.deleteDialog.planNote')}</p>
      <form noValidate onSubmit={onSubmit} className="flex flex-col gap-3">
        <TextField
          label={t('privacy.deleteDialog.field')}
          autoComplete="off"
          autoCapitalize="characters"
          error={errors.confirmation?.message}
          {...form.register('confirmation')}
        />
        <Button
          type="submit"
          variant={confirmed ? 'danger' : 'disabled'}
          block
          loading={deleting}
          disabled={!confirmed || deleting}
        >
          {t('privacy.deleteDialog.confirm')}
        </Button>
        <Button variant="secondary" block disabled={deleting} onClick={onClose}>
          {t('privacy.deleteDialog.keep')}
        </Button>
      </form>
    </Dialog>
  );
}
