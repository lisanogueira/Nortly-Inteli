import type { OnboardingAnswers, OnboardingCareer } from '../interfaces/onboarding.interface';
import type { OnboardingDraft, OnboardingStep } from '../interfaces/onboarding-step.interface';
import type { GreetingPeriod, PreviewModel } from '../interfaces/onboarding-view.interface';
import { stepIndexOf } from './use-onboarding-progress';

const eveningStartsAt = 18;
const afternoonStartsAt = 12;
const morningStartsAt = 5;

export const firstCareerId = 'eixo-prova';

export function greetingOf(hour: number): GreetingPeriod {
  if (hour >= eveningStartsAt || hour < morningStartsAt) return 'night';
  if (hour >= afternoonStartsAt) return 'afternoon';
  return 'morning';
}

export function startingCareer(careers: OnboardingCareer[]): OnboardingCareer | null {
  return (
    careers.find((career) => career.id === firstCareerId && career.published) ??
    careers.find((career) => career.published) ??
    null
  );
}

export function answersFrom(
  draft: OnboardingDraft,
  career: OnboardingCareer | null,
): OnboardingAnswers | null {
  if (!draft.familiarity || !draft.startingPoint || !career || draft.nickname.trim() === '') {
    return null;
  }
  return {
    nickname: draft.nickname.trim(),
    phone: draft.phone,
    level: draft.familiarity,
    startingPoint: draft.startingPoint,
    knowsGoal: false,
    careerId: career.id,
    reminderTime: draft.reminderTime,
    discoveryAnswers: [],
  };
}

export interface PreviewInput {
  draft: OnboardingDraft;
  step: OnboardingStep;
  career: OnboardingCareer | null;
  greeting: GreetingPeriod;
  liveReminderTime: string | null;
}

export function buildPreview({
  draft,
  step,
  career,
  greeting,
  liveReminderTime,
}: PreviewInput): PreviewModel {
  const stepIndex = stepIndexOf(step);
  const reminderTime = step.kind === 'reminder' ? liveReminderTime : draft.reminderTime;
  const showsTrail = stepIndex >= stepIndexOf({ kind: 'start' }) && draft.familiarity !== null;
  return {
    stepIndex,
    nickname: draft.nickname.trim(),
    greeting,
    familiarity: draft.familiarity,
    startingPoint: draft.startingPoint,
    career: showsTrail ? career : null,
    reminderTime: stepIndex >= stepIndexOf({ kind: 'reminder' }) ? reminderTime : null,
    locked: step.kind === 'account',
  };
}
