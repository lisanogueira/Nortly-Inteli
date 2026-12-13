import type {
  DiscoveryAnswer,
  DiscoveryQuestion,
  OnboardingAnswers,
  OnboardingCareer,
} from '../interfaces/onboarding.interface';
import type { OnboardingDraft, OnboardingStep } from '../interfaces/onboarding-step.interface';
import type { GreetingPeriod, PreviewModel } from '../interfaces/onboarding-view.interface';
import { stepIndexOf } from './use-onboarding-progress';

const eveningStartsAt = 18;
const afternoonStartsAt = 12;
const morningStartsAt = 5;

export function greetingOf(hour: number): GreetingPeriod {
  if (hour >= eveningStartsAt || hour < morningStartsAt) return 'night';
  if (hour >= afternoonStartsAt) return 'afternoon';
  return 'morning';
}

export function orderedAnswers(
  questions: DiscoveryQuestion[],
  answers: Record<string, string>,
): DiscoveryAnswer[] {
  return questions.flatMap((question) => {
    const optionId = answers[question.id];
    return optionId ? [{ questionId: question.id, optionId }] : [];
  });
}

export function answersFrom(
  draft: OnboardingDraft,
  questions: DiscoveryQuestion[],
): OnboardingAnswers | null {
  if (!draft.level || !draft.startingPoint || !draft.careerId || draft.nickname.trim() === '') {
    return null;
  }
  return {
    nickname: draft.nickname.trim(),
    phone: draft.phone,
    level: draft.level,
    startingPoint: draft.startingPoint,
    knowsGoal: draft.goal === 'knows',
    careerId: draft.careerId,
    reminderTime: draft.reminderTime,
    discoveryAnswers: orderedAnswers(questions, draft.discoveryAnswers),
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
  return {
    stepIndex,
    nickname: draft.nickname.trim(),
    greeting,
    level: draft.level,
    startingPoint: draft.startingPoint,
    goal: draft.goal,
    career: career?.published ? career : null,
    reminderTime: stepIndex >= stepIndexOf({ kind: 'reminder' }) ? reminderTime : null,
    locked: step.kind === 'account' || step.kind === 'plan',
  };
}
