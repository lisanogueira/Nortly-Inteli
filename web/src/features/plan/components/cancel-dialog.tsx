import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';

export interface CancelDialogProps {
  open: boolean;
  endsOn: string;
  canceling: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function CancelDialog({ open, endsOn, canceling, onConfirm, onClose }: CancelDialogProps) {
  const { t } = useTranslation('plan');
  return (
    <Dialog
      open={open}
      title={t('cancel.title')}
      description={t('cancel.body', { date: endsOn })}
      onClose={onClose}
    >
      <p className="text-sm text-muted">{t('cancel.keepFree')}</p>
      <Button variant="dangerSoft" block loading={canceling} onClick={onConfirm}>
        {t('cancel.confirm')}
      </Button>
      <Button block disabled={canceling} onClick={onClose}>
        {t('cancel.keep')}
      </Button>
    </Dialog>
  );
}
