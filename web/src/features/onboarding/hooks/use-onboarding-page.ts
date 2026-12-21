import { useQuery } from '@tanstack/react-query';
import type { OnboardingCatalog } from '../interfaces/onboarding.interface';
import { onboardingCareersQueryOptions } from '../services/onboarding.queries';
import type { OnboardingSession } from './use-onboarding-flow';

export type OnboardingPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; catalog: OnboardingCatalog; session: OnboardingSession | null };

export function useOnboardingPage(session: OnboardingSession | null): OnboardingPageState {
  const careers = useQuery(onboardingCareersQueryOptions());

  if (careers.isPending) return { status: 'loading' };
  if (careers.isError) {
    return {
      status: 'error',
      retry: () => {
        void careers.refetch();
      },
    };
  }
  return { status: 'success', catalog: { careers: careers.data }, session };
}
