import type { User } from '@/features/auth';

export const familiarityIds = ['knows-inteli', 'new-to-inteli'] as const;
export const startingPointIds = ['studying', 'other-area', 'restarting', 'first-contact'] as const;
export const reminderPresets = ['07:00', '12:30', '19:30', '21:00'] as const;

export type FamiliarityId = (typeof familiarityIds)[number];
export type StartingPointId = (typeof startingPointIds)[number];
export type ReminderPreset = (typeof reminderPresets)[number];

export interface OnboardingTaskPreview {
  id: string;
  title: string;
  minutes: number;
  xp: number;
}

export interface OnboardingStage {
  index: number;
  title: string;
  tasks: OnboardingTaskPreview[];
}

export interface OnboardingCareer {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  dayToDay: string[];
  totalStages: number;
  stages: OnboardingStage[];
  firstTask: OnboardingTaskPreview | null;
}

export interface DiscoveryAnswer {
  questionId: string;
  optionId: string;
}

export interface OnboardingCatalog {
  careers: OnboardingCareer[];
}

export type RegisterMethod = 'email' | 'google' | 'github';

export interface OnboardingAnswers {
  nickname: string;
  phone: string;
  level: FamiliarityId;
  startingPoint: StartingPointId;
  knowsGoal: boolean;
  careerId: string;
  reminderTime: string | null;
  discoveryAnswers: DiscoveryAnswer[];
}

export type CompleteOnboardingInput = OnboardingAnswers;

export interface RegisterInput extends OnboardingAnswers {
  method: RegisterMethod;
  email?: string | undefined;
  password?: string | undefined;
}

export interface CompleteOnboardingResult {
  careerId: string;
  firstTaskId: string | null;
}

export interface RegisterResult extends CompleteOnboardingResult {
  user: User;
}
