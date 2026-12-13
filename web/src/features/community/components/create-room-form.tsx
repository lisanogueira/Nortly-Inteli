import type { UseFormReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { Button } from '@/shared/ui/button';
import { Callout } from '@/shared/ui/callout';
import { Pill } from '@/shared/ui/pill';
import { Segmented } from '@/shared/ui/segmented';
import { TextField } from '@/shared/ui/text-field';
import { useCareerNames } from '../hooks/use-career-names';
import type { RoomDay } from '../interfaces/room.interface';
import type { RoomFormValues } from '../schemas/community-forms.schema';

const days: RoomDay[] = ['today', 'tomorrow'];

export interface CreateRoomFormProps {
  form: UseFormReturn<RoomFormValues>;
  values: RoomFormValues;
  onContinue: () => void;
}

export function CreateRoomForm({ form, values, onContinue }: CreateRoomFormProps) {
  const { t } = useTranslation('community');
  const { options } = useCareerNames();
  const { errors } = form.formState;
  return (
    <form
      noValidate
      className="flex flex-col gap-4"
      onSubmit={(event) => {
        event.preventDefault();
        onContinue();
      }}
    >
      <TextField
        label={t('createRoom.name')}
        placeholder={t('createRoom.namePlaceholder')}
        error={errors.name?.message}
        {...form.register('name')}
      />
      <div role="group" aria-label={t('createRoom.career')} className="flex flex-col gap-2">
        <span className="text-lab font-bold">{t('createRoom.career')}</span>
        <div className="flex flex-wrap gap-2">
          {options.map((career) => (
            <Pill
              key={career.id}
              selected={values.careerId === career.id}
              onClick={() => {
                form.setValue('careerId', career.id);
              }}
            >
              {career.name}
            </Pill>
          ))}
        </div>
      </div>
      <div className="grid grid-cols-2 gap-3">
        <div role="group" aria-label={t('createRoom.day')} className="flex flex-col gap-2">
          <span className="text-lab font-bold">{t('createRoom.day')}</span>
          <div className="flex flex-wrap gap-2">
            {days.map((day) => (
              <Pill
                key={day}
                selected={values.day === day}
                onClick={() => {
                  form.setValue('day', day);
                }}
              >
                {t(`rooms.days.${day}`)}
              </Pill>
            ))}
          </div>
        </div>
        <TextField
          label={t('createRoom.time')}
          type="time"
          error={errors.time?.message}
          {...form.register('time')}
        />
      </div>
      <div className="flex flex-col gap-2">
        <span className="text-lab font-bold">{t('createRoom.focus')}</span>
        <Segmented
          label={t('createRoom.focus')}
          value={values.focusMinutes === 50 ? '50' : '25'}
          onChange={(value) => {
            form.setValue('focusMinutes', value === '50' ? 50 : 25);
          }}
          options={[
            { value: '25', label: t('createRoom.focusOption', { minutes: 25 }) },
            { value: '50', label: t('createRoom.focusOption', { minutes: 50 }) },
          ]}
        />
      </div>
      <Callout icon="info">{t('createRoom.capacity')}</Callout>
      <Button type="submit" block>
        {t('createRoom.continue')}
      </Button>
    </form>
  );
}
