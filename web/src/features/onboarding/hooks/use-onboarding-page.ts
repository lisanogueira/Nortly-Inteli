import { useQuery } from '@tanstack/react-query';
import type { OnboardingCatalog } from '../interfaces/onboarding.interface';
import {
  discoveryQuestionsQueryOptions,
  onboardingCareersQueryOptions,
} from '../services/onboarding.queries';
import type { OnboardingSession } from './use-onboarding-flow';

export type OnboardingPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; catalog: OnboardingCatalog; session: OnboardingSession | null };

export function useOnboardingPage(session: OnboardingSession | null): OnboardingPageState {
  const careers = useQuery(onboardingCareersQueryOptions());
  const questions = useQuery(discoveryQuestionsQueryOptions());

  if (careers.isPending || questions.isPending) return { status: 'loading' };
  if (careers.isError || questions.isError) {
    return {
      status: 'error',
      retry: () => {
        void careers.refetch();
        void questions.refetch();
      },
    };
  }
  return {
    status: 'success',
    catalog: { careers: careers.data, questions: questions.data },
    session,
  };
}
