import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import type { TrailCareer } from '../interfaces/trail.interface';

export interface SwitchConfirmDialogProps {
  career: TrailCareer | null;
  switching: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

export function SwitchConfirmDialog({
  career,
  switching,
  onConfirm,
  onCancel,
}: SwitchConfirmDialogProps) {
  const { t } = useTranslation('trail');
  return (
    <Dialog
      open={career !== null}
      onClose={onCancel}
      title={t('switch.confirm.title', { career: career?.name ?? '' })}
      description={t('switch.confirm.body')}
    >
      <div className="flex flex-wrap gap-3">
        <Button onClick={onConfirm} loading={switching}>
          {t('switch.confirm.action')}
        </Button>
        <Button variant="secondary" onClick={onCancel} disabled={switching}>
          {t('switch.confirm.cancel')}
        </Button>
      </div>
    </Dialog>
  );
}
