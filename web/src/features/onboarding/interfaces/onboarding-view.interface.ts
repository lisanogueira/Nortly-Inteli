import type { OnboardingStep } from './onboarding-step.interface';
import type { BaseSyntheticEvent } from 'react';
import type { UseFormRegisterReturn } from 'react-hook-form';
import type {
  FamiliarityId,
  OnboardingCareer,
  RegisterMethod,
  ReminderPreset,
  StartingPointId,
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
  submit: (event?: BaseSyntheticEvent) => void;
}

export type GreetingPeriod = 'morning' | 'afternoon' | 'night';

export interface PreviewModel {
  stepIndex: number;
  nickname: string;
  greeting: GreetingPeriod;
  familiarity: FamiliarityId | null;
  startingPoint: StartingPointId | null;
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
  | ({ kind: 'familiarity' } & ChoiceView<FamiliarityId>)
  | ({ kind: 'start' } & ChoiceView<StartingPointId>)
  | { kind: 'reminder'; reminder: ReminderController }
  | { kind: 'account'; account: AccountController };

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
