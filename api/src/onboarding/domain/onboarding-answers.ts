export type OnboardingLevel =
  'knows-inteli' | 'new-to-inteli' | 'never-studied' | 'tried-alone' | 'courses' | 'works-in-tech';

export type OnboardingStartingPoint = 'studying' | 'other-area' | 'restarting' | 'first-contact';

export interface OnboardingAnswers {
  nickname: string;
  phone: string | null;
  level: OnboardingLevel;
  startingPoint: OnboardingStartingPoint;
  knowsGoal: boolean;
  careerId: string;
  reminderTime: string | null;
  discoveryAnswers: { questionId: string; optionId: string }[];
}
