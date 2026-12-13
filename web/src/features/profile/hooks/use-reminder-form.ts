import type { BaseSyntheticEvent } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm, useWatch } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { ReminderFormValues } from '../interfaces/notifications.interface';
import { reminderFormSchema } from '../schemas/notifications.schema';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

export const reminderPresets = ['07:00', '12:30', '19:30', '21:00'] as const;

function optionsFor(savedTime: string): string[] {
  const all = new Set<string>([...reminderPresets, savedTime]);
  return Array.from(all).sort();
}

export function useReminderForm(savedTime: string) {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const form = useForm<ReminderFormValues>({
    resolver: zodResolver(reminderFormSchema),
    defaultValues: { time: savedTime },
  });
  const selected = useWatch({ control: form.control, name: 'time' });
  const save = useMutation({
    mutationFn: (values: ReminderFormValues) =>
      profileService.updatePreferences({ reminderTime: values.time }),
    onSuccess: (preferences) => {
      queryClient.setQueryData(profileKeys.preferences(), preferences);
      form.reset({ time: preferences.reminderTime });
      toast.success(t('notifications.reminder.saved', { time: preferences.reminderTime }));
    },
    onError: () => {
      toast.error(t('notifications.reminder.saveError'));
    },
  });
  return {
    options: optionsFor(savedTime),
    selected,
    saving: save.isPending,
    pick: (time: string) => {
      form.setValue('time', time, { shouldValidate: true });
    },
    submit: (event?: BaseSyntheticEvent) => {
      void form.handleSubmit((values) => {
        save.mutate(values);
      })(event);
    },
  };
}

export type ReminderFormController = ReturnType<typeof useReminderForm>;
