import type { OnboardingStep } from '../interfaces/onboarding-step.interface';

export const onboardingStepTotal = 5;

const indexByStep: Record<OnboardingStep['kind'], number> = {
  nickname: 0,
  familiarity: 1,
  start: 2,
  reminder: 3,
  account: 4,
};

export function stepIndexOf(step: OnboardingStep): number {
  return indexByStep[step.kind];
}
