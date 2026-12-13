import { useQuery } from '@tanstack/react-query';
import type { OnboardingCareer } from '../interfaces/onboarding.interface';
import { onboardingCareersQueryOptions } from '../services/onboarding.queries';

const noCareers: OnboardingCareer[] = [];

export interface CareersView {
  careers: OnboardingCareer[];
  isPending: boolean;
}

export function useCareers(): CareersView {
  const query = useQuery({
    ...onboardingCareersQueryOptions(),
    select: (careers) => careers.filter((career) => career.published),
  });
  return { careers: query.data ?? noCareers, isPending: query.isPending };
}
