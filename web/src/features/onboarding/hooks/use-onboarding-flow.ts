import type { OnboardingCatalog } from '../interfaces/onboarding.interface';
import type { OnboardingStep } from '../interfaces/onboarding-step.interface';
import type { OnboardingFlow, OnboardingView } from '../interfaces/onboarding-view.interface';
import { useState } from 'react';
import { answersFrom, buildPreview, greetingOf, startingCareer } from './use-preview-model';
import { useAccountStep } from './use-account-step';
import { useNicknameStep } from './use-nickname-step';
import { useOnboardingDraft } from './use-onboarding-draft';
import { onboardingStepTotal, stepIndexOf } from './use-onboarding-progress';
import { useReminder } from './use-reminder';

export interface OnboardingSession {
  id: string;
  name: string;
}

export function useOnboardingFlow(
  catalog: OnboardingCatalog,
  session: OnboardingSession | null,
): OnboardingFlow {
  const { draft, patch, push, pop, rewindTo, setHistory } = useOnboardingDraft(session?.name ?? '');
  const [greeting] = useState(() => greetingOf(new Date().getHours()));
  const [resumeHistory, setResumeHistory] = useState<OnboardingStep[] | null>(null);
  const career = startingCareer(catalog.careers);
  const step = draft.history.at(-1) ?? { kind: 'nickname' };
  const nickname = useNicknameStep({
    nickname: draft.nickname,
    phone: draft.phone,
    onChange: (values) => {
      patch(values);
    },
    onDone: (value, phone) => {
      if (resumeHistory) {
        const target = resumeHistory;
        setResumeHistory(null);
        setHistory(target, { nickname: value, phone });
        return;
      }
      push({ kind: 'familiarity' }, { nickname: value, phone });
    },
  });
  const account = useAccountStep({
    legacy: session !== null,
    phone: draft.phone,
    knowsInteli: draft.familiarity === 'knows-inteli',
    answersFor: () => answersFrom(draft, career),
    onEmailTaken: pop,
    onPhoneTaken: () => {
      nickname.rejectTakenPhone();
      setResumeHistory(draft.history);
      rewindTo((entry) => entry.kind === 'nickname');
    },
  });
  const reminder = useReminder({
    savedTime: draft.reminderTime,
    onTimeChange: (reminderTime) => {
      patch({ reminderTime });
    },
    onDone: (reminderTime) => {
      push({ kind: 'account' }, { reminderTime });
    },
  });

  function resolveView(current: OnboardingStep): OnboardingView {
    switch (current.kind) {
      case 'nickname':
        return { kind: 'nickname', ...nickname };
      case 'familiarity':
        return {
          kind: 'familiarity',
          selected: draft.familiarity,
          select: (familiarity) => {
            patch({ familiarity });
          },
          next: () => {
            if (draft.familiarity) push({ kind: 'start' });
          },
        };
      case 'start':
        return {
          kind: 'start',
          selected: draft.startingPoint,
          select: (startingPoint) => {
            patch({ startingPoint });
          },
          next: () => {
            if (draft.startingPoint) push({ kind: 'reminder' });
          },
        };
      case 'reminder':
        return { kind: 'reminder', reminder };
      case 'account':
        return { kind: 'account', account };
    }
  }

  return {
    view: resolveView(step),
    stepKey: `${String(draft.history.length)}-${step.kind}`,
    stepIndex: stepIndexOf(step),
    stepTotal: onboardingStepTotal,
    captionKey: step.kind,
    preview: buildPreview({
      draft,
      step,
      greeting,
      career,
      liveReminderTime: reminder.validTime,
    }),
    canGoBack: draft.history.length > 1 && !account.finishing,
    goBack: pop,
  };
}
