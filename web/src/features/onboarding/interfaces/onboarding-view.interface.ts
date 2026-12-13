import type { OnboardingStep } from './onboarding-step.interface';
import type { BaseSyntheticEvent } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import type {
  DiscoveryQuestion,
  GoalId,
  LevelId,
  OnboardingCareer,
  RegisterMethod,
  ReminderPreset,
  StartingPointId,
  SuggestedCareer,
} from './onboarding.interface';

export interface NicknameController {
  field: UseFormRegisterReturn<'nickname'>;
  phoneField: UseFormRegisterReturn<'phone'>;
  error: string | undefined;
  phoneError: string | undefined;
  rejectTakenPhone: () => void;
  submit: (event?: BaseSyntheticEvent) => void;
}

export type AccountStage = 'method' | 'email';

export interface AccountController {
  legacy: boolean;
  stage: AccountStage;
  chooseEmail: () => void;
  backStage: () => void;
  phone: string;
  emailField: UseFormRegisterReturn<'email'>;
  passwordField: UseFormRegisterReturn<'password'>;
  emailError: string | undefined;
  passwordError: string | undefined;
  pendingMethod: RegisterMethod | null;
  finishing: boolean;
  continueWith: (method: 'google' | 'github') => void;
  continueAfterPlan: () => void;
  submit: (event?: BaseSyntheticEvent) => void;
}

export type GreetingPeriod = 'morning' | 'afternoon' | 'night';

export interface PreviewModel {
  stepIndex: number;
  nickname: string;
  greeting: GreetingPeriod;
  level: LevelId | null;
  startingPoint: StartingPointId | null;
  goal: GoalId | null;
  career: OnboardingCareer | null;
  reminderTime: string | null;
  locked: boolean;
}

export type ReminderChoice = ReminderPreset | 'custom';
export type PermissionNotice = 'none' | 'asking' | 'denied' | 'unsupported';

export interface ReminderController {
  presets: readonly ReminderPreset[];
  choice: ReminderChoice;
  customTime: string;
  validTime: string | null;
  notice: PermissionNotice;
  choose: (next: ReminderChoice) => void;
  changeCustomTime: (value: string) => void;
  enable: () => Promise<void>;
  continueAnyway: () => void;
  skip: () => void;
}

export interface ChoiceView<Id extends string> {
  selected: Id | null;
  select: (id: Id) => void;
  next: () => void;
}

export type OnboardingView =
  | ({ kind: 'nickname' } & NicknameController)
  | ({ kind: 'level' } & ChoiceView<LevelId>)
  | ({ kind: 'start' } & ChoiceView<StartingPointId>)
  | ({ kind: 'goal' } & ChoiceView<GoalId>)
  | {
      kind: 'careers';
      careers: OnboardingCareer[];
      selected: string | null;
      select: (id: string) => void;
      next: () => void;
      discover: () => void;
    }
  | {
      kind: 'career';
      career: OnboardingCareer;
      choose: () => void;
      back: () => void;
      waitlistJoined: boolean;
      waitlistPending: boolean;
      joinWaitlist: () => void;
    }
  | ({
      kind: 'discovery';
      question: DiscoveryQuestion;
      index: number;
      total: number;
      isLast: boolean;
      submitting: boolean;
    } & ChoiceView<string>)
  | {
      kind: 'suggestions';
      suggestions: SuggestedCareer[];
      open: (id: string) => void;
      redo: () => void;
      seeAll: () => void;
    }
  | { kind: 'reminder'; reminder: ReminderController }
  | { kind: 'account'; account: AccountController }
  | { kind: 'plan'; continue: () => void; finishing: boolean };

export interface OnboardingFlow {
  view: OnboardingView;
  stepKey: string;
  stepIndex: number;
  stepTotal: number;
  captionKey: OnboardingStep['kind'];
  preview: PreviewModel;
  canGoBack: boolean;
  goBack: () => void;
}
