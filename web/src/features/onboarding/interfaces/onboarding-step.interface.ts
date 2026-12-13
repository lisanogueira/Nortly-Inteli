import type { CareerSuggestion, GoalId, LevelId, StartingPointId } from './onboarding.interface';

export type OnboardingStep =
  | { kind: 'nickname' }
  | { kind: 'level' }
  | { kind: 'start' }
  | { kind: 'goal' }
  | { kind: 'careers' }
  | { kind: 'career'; careerId: string }
  | { kind: 'discovery'; index: number }
  | { kind: 'suggestions' }
  | { kind: 'reminder' }
  | { kind: 'account' }
  | { kind: 'plan' };

export interface OnboardingDraft {
  history: OnboardingStep[];
  nickname: string;
  phone: string;
  level: LevelId | null;
  startingPoint: StartingPointId | null;
  goal: GoalId | null;
  discoveryAnswers: Record<string, string>;
  suggestions: CareerSuggestion[] | null;
  careerId: string | null;
  reminderTime: string | null;
}
