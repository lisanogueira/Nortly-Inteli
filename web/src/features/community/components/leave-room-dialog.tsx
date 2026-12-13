import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Dialog } from '@/shared/ui/dialog';

export interface LeaveRoomDialogProps {
  open: boolean;
  studied: number;
  missing: number;
  streakCounted: boolean;
  leaving: boolean;
  onStay: () => void;
  onLeave: () => void;
}

export function LeaveRoomDialog({
  open,
  studied,
  missing,
  streakCounted,
  leaving,
  onStay,
  onLeave,
}: LeaveRoomDialogProps) {
  const { t } = useTranslation('community');
  return (
    <Dialog
      open={open}
      title={t('room.leaveTitle')}
      description={
        streakCounted ? t('room.leaveDone') : t('room.leavePending', { studied, missing })
      }
      onClose={onStay}
    >
      <div className="flex flex-col gap-2 pt-1">
        <Button block onClick={onStay}>
          {t('room.stay')}
        </Button>
        <Button variant="dangerSoft" block loading={leaving} onClick={onLeave}>
          {t('room.leave')}
        </Button>
      </div>
    </Dialog>
  );
}
