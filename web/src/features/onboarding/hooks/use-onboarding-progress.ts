import type { OnboardingStep } from '../interfaces/onboarding-step.interface';

export const onboardingStepTotal = 11;

const indexByStep: Record<OnboardingStep['kind'], number> = {
  nickname: 0,
  level: 1,
  start: 2,
  goal: 3,
  careers: 4,
  discovery: 5,
  suggestions: 6,
  career: 7,
  reminder: 8,
  account: 9,
  plan: 10,
};

export function stepIndexOf(step: OnboardingStep): number {
  return indexByStep[step.kind];
}
