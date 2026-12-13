import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type {
  NotificationPreferences,
  NotificationPreferencesPatch,
  PreferenceKey,
} from '../interfaces/notifications.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

export function usePreferenceToggle(): (key: PreferenceKey, value: boolean) => void {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const key = profileKeys.preferences();
  const mutation = useMutation({
    mutationFn: (patch: NotificationPreferencesPatch) => profileService.updatePreferences(patch),
    onMutate: async (patch) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<NotificationPreferences>(key);
      if (previous)
        queryClient.setQueryData<NotificationPreferences>(key, { ...previous, ...patch });
      return { previous };
    },
    onError: (_error, _patch, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(t('notifications.preferences.saveError'));
    },
    onSuccess: (preferences) => {
      queryClient.setQueryData(key, preferences);
      toast.success(t('notifications.preferences.saved'));
    },
  });
  return (preferenceKey, value) => {
    mutation.mutate({ [preferenceKey]: value });
  };
}
