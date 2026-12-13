import { useMutation } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { OnboardingCareer } from '../interfaces/onboarding.interface';
import { onboardingService } from '../services/onboarding.service';

export function useCareerWaitlist() {
  const { t } = useTranslation('onboarding');
  const { t: tCommon } = useTranslation();
  const toast = useToast();
  const [joined, setJoined] = useState<string[]>([]);
  const mutation = useMutation({
    mutationFn: (career: OnboardingCareer) => onboardingService.notifyWhenOpen(career.id),
    onSuccess: (_, career) => {
      setJoined((current) => [...current, career.id]);
      toast.success(t('details.notifiedToast', { career: career.name }));
    },
    onError: () => {
      toast.error(tCommon('states.errorBody'));
    },
  });
  return {
    isJoined: (careerId: string) => joined.includes(careerId),
    pendingCareerId: mutation.isPending ? mutation.variables.id : null,
    join: (career: OnboardingCareer) => {
      mutation.mutate(career);
    },
  };
}
