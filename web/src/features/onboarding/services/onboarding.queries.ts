import { queryOptions } from '@tanstack/react-query';
import { onboardingService } from './onboarding.service';

export const onboardingKeys = {
  all: ['onboarding'] as const,
  careers: () => [...onboardingKeys.all, 'careers'] as const,
};

export function onboardingCareersQueryOptions() {
  return queryOptions({
    queryKey: onboardingKeys.careers(),
    queryFn: () => onboardingService.careers(),
  });
}
