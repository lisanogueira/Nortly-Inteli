import type { FamiliarityId, StartingPointId } from './onboarding.interface';

export type OnboardingStep =
  | { kind: 'nickname' }
  | { kind: 'familiarity' }
  | { kind: 'start' }
  | { kind: 'reminder' }
  | { kind: 'account' };

export interface OnboardingDraft {
  history: OnboardingStep[];
  nickname: string;
  phone: string;
  familiarity: FamiliarityId | null;
  startingPoint: StartingPointId | null;
  reminderTime: string | null;
}
