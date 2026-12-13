import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';
import { IconTile } from '@/shared/ui/icon-tile';
import type { BlockTarget } from '../interfaces/moderation.interface';

export interface BlockDialogProps {
  target: BlockTarget | null;
  sending: boolean;
  onConfirm: () => void;
  onClose: () => void;
}

export function BlockDialog({ target, sending, onConfirm, onClose }: BlockDialogProps) {
  const { t } = useTranslation('community');
  if (!target) return null;
  return (
    <Dialog open title={t('block.title', { name: target.name })} onClose={onClose}>
      <IconTile icon="block" tone="erroTint" />
      <p className="text-lead text-ink-2">{t('block.body', { name: target.name })}</p>
      <p className="text-sm text-muted">{t('block.note')}</p>
      <div className="flex flex-col gap-2 pt-1">
        <Button variant="danger" block loading={sending} onClick={onConfirm}>
          {t('block.confirm')}
        </Button>
        <Button variant="ghost" block onClick={onClose}>
          {t('block.cancel')}
        </Button>
      </div>
    </Dialog>
  );
}
