export type OnboardingLevel = 'never-studied' | 'tried-alone' | 'courses' | 'works-in-tech';

export type OnboardingStartingPoint = 'studying' | 'other-area' | 'restarting' | 'first-contact';

export interface OnboardingAnswers {
  nickname: string;
  phone: string;
  level: OnboardingLevel;
  startingPoint: OnboardingStartingPoint;
  knowsGoal: boolean;
  careerId: string;
  reminderTime: string | null;
  discoveryAnswers: { questionId: string; optionId: string }[];
}
