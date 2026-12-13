import { useMutation } from '@tanstack/react-query';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { CareerSuggestion, DiscoveryAnswer } from '../interfaces/onboarding.interface';
import { onboardingService } from '../services/onboarding.service';

export function useDiscoverySuggestions(onSuggested: (suggestions: CareerSuggestion[]) => void) {
  const { t } = useTranslation('onboarding');
  const toast = useToast();
  const mutation = useMutation({
    mutationFn: (answers: DiscoveryAnswer[]) => onboardingService.suggest(answers),
    onSuccess: onSuggested,
    onError: () => {
      toast.error(t('discovery.error'));
    },
  });
  return {
    submitting: mutation.isPending,
    submit: (answers: DiscoveryAnswer[]) => {
      mutation.mutate(answers);
    },
  };
}
