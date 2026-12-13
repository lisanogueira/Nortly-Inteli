import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Dialog } from '@/shared/ui/dialog';
import type { RoomFormValues } from '../schemas/community-forms.schema';
import { CreateRoomForm } from './create-room-form';
import { CreateRoomSummary } from './create-room-summary';

export interface CreateRoomDialogProps {
  open: boolean;
  step: 'form' | 'confirm';
  form: UseFormReturn<RoomFormValues>;
  values: RoomFormValues;
  submitting: boolean;
  onContinue: () => void;
  onEdit: () => void;
  onSubmit: () => void;
  onClose: () => void;
}

export function CreateRoomDialog(props: CreateRoomDialogProps) {
  const { t } = useTranslation('community');
  return (
    <Dialog
      open={props.open}
      title={props.step === 'form' ? t('createRoom.title') : t('createRoom.confirmTitle')}
      onClose={props.onClose}
      className="w-[min(560px,calc(100vw-32px))]"
    >
      {props.step === 'form' ? (
        <CreateRoomForm form={props.form} values={props.values} onContinue={props.onContinue} />
      ) : (
        <CreateRoomSummary
          values={props.values}
          submitting={props.submitting}
          onSubmit={props.onSubmit}
          onEdit={props.onEdit}
        />
      )}
    </Dialog>
  );
}
