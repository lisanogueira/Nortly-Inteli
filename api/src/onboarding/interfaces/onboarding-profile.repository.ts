import type { Tx } from '../../database/tx';

export interface DiscoveryAnswerRecord {
  questionId: string;
  optionId: string;
}

export interface OnboardingProfileRecord {
  userId: string;
  level: string;
  startingPoint: string;
  knowsGoal: boolean;
  reminderTime: string | null;
  discoveryAnswers: DiscoveryAnswerRecord[];
  completedAt: Date;
}

export interface OnboardingProfileRepository {
  create(tx: Tx, profile: OnboardingProfileRecord): Promise<void>;
}

export const ONBOARDING_PROFILE_REPOSITORY = Symbol('ONBOARDING_PROFILE_REPOSITORY');
