import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { ListRow } from '@/shared/ui/list-row';
import { useCareerNames } from '../hooks/use-career-names';
import type { RoomFormValues } from '../schemas/community-forms.schema';

export interface CreateRoomSummaryProps {
  values: RoomFormValues;
  submitting: boolean;
  onSubmit: () => void;
  onEdit: () => void;
}

export function CreateRoomSummary({
  values,
  submitting,
  onSubmit,
  onEdit,
}: CreateRoomSummaryProps) {
  const { t } = useTranslation('community');
  const { nameOf } = useCareerNames();
  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-col">
        <ListRow icon="edit" title={values.name} description={t('createRoom.summaryName')} />
        <ListRow
          icon="trail"
          title={nameOf(values.careerId)}
          description={t('createRoom.summaryCareer')}
        />
        <ListRow
          icon="calendar"
          title={t('createRoom.when', {
            day: t(`rooms.days.${values.day}`),
            time: values.time.replace(':', 'h'),
          })}
          description={t('createRoom.summaryWhen')}
        />
        <ListRow
          icon="timer"
          title={t('createRoom.focusSummary', { minutes: values.focusMinutes })}
          description={t('createRoom.summaryFocus')}
        />
      </div>
      <p className="text-sm text-muted">{t('createRoom.cancelNote')}</p>
      <div className="flex flex-col gap-2">
        <Button block loading={submitting} onClick={onSubmit}>
          {t('createRoom.submit')}
        </Button>
        <Button variant="secondary" block onClick={onEdit}>
          {t('createRoom.edit')}
        </Button>
      </div>
    </div>
  );
}
