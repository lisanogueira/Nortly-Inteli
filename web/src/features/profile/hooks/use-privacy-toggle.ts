import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { PrivacyChange, ProfileOverview } from '../interfaces/profile.interface';
import { profileKeys } from '../services/profile.queries';
import { profileService } from '../services/profile.service';

export function usePrivacyToggle(): (change: PrivacyChange) => void {
  const { t } = useTranslation('profile');
  const toast = useToast();
  const queryClient = useQueryClient();
  const key = profileKeys.overview();
  const mutation = useMutation({
    mutationFn: (change: PrivacyChange) =>
      profileService.updatePrivacy({ [change.key]: change.value }),
    onMutate: async (change) => {
      await queryClient.cancelQueries({ queryKey: key });
      const previous = queryClient.getQueryData<ProfileOverview>(key);
      if (previous) {
        queryClient.setQueryData<ProfileOverview>(key, {
          ...previous,
          privacy: { ...previous.privacy, [change.key]: change.value },
        });
      }
      return { previous };
    },
    onError: (_error, _change, context) => {
      if (context?.previous) queryClient.setQueryData(key, context.previous);
      toast.error(t('privacy.profile.saveError'));
    },
    onSuccess: (privacy, change) => {
      const current = queryClient.getQueryData<ProfileOverview>(key);
      if (current) queryClient.setQueryData<ProfileOverview>(key, { ...current, privacy });
      toast.success(change.value ? t('privacy.profile.savedOn') : t('privacy.profile.savedOff'));
    },
  });
  return (change) => {
    mutation.mutate(change);
  };
}
