import type { OnboardingCatalog } from '../interfaces/onboarding.interface';
import type { OnboardingStep } from '../interfaces/onboarding-step.interface';
import type { OnboardingFlow, OnboardingView } from '../interfaces/onboarding-view.interface';
import { useState } from 'react';
import { answersFrom, buildPreview, greetingOf, orderedAnswers } from './use-preview-model';
import { useCareerWaitlist } from './use-career-waitlist';
import { useDiscoverySuggestions } from './use-discovery-suggestions';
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
  const { draft, patch, push, pop, rewindTo, setHistory } = useOnboardingDraft(
    session?.name ?? '',
    session !== null,
  );
  const [greeting] = useState(() => greetingOf(new Date().getHours()));
  const [resumeHistory, setResumeHistory] = useState<OnboardingStep[] | null>(null);
  const { careers, questions } = catalog;
  const step = draft.history.at(-1) ?? { kind: 'nickname' };
  const waitlist = useCareerWaitlist();
  const discovery = useDiscoverySuggestions((suggestions) => {
    push({ kind: 'suggestions' }, { suggestions });
  });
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
      push({ kind: 'level' }, { nickname: value, phone });
    },
  });
  const account = useAccountStep({
    legacy: session !== null,
    phone: draft.phone,
    answersFor: () => answersFrom(draft, questions),
    onChoosePlan: () => {
      push({ kind: 'plan' });
    },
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

  const findCareer = (id: string | null) => careers.find((career) => career.id === id) ?? null;
  const openCareer = (careerId: string) => {
    push({ kind: 'career', careerId });
  };
  const startDiscovery = () => {
    push({ kind: 'discovery', index: 0 }, { goal: 'discover' });
  };
  const careersView: OnboardingView = {
    kind: 'careers',
    careers,
    selected: draft.careerId,
    select: (careerId) => {
      patch({ careerId });
    },
    next: () => {
      if (draft.careerId) openCareer(draft.careerId);
    },
    discover: startDiscovery,
  };

  function resolveView(current: OnboardingStep): OnboardingView {
    switch (current.kind) {
      case 'nickname':
        return { kind: 'nickname', ...nickname };
      case 'level':
        return {
          kind: 'level',
          selected: draft.level,
          select: (level) => {
            patch({ level });
          },
          next: () => {
            if (draft.level) push({ kind: 'start' });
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
            if (draft.startingPoint) push({ kind: 'goal' });
          },
        };
      case 'goal':
        return {
          kind: 'goal',
          selected: draft.goal,
          select: (goal) => {
            patch({ goal });
          },
          next: () => {
            if (draft.goal === 'knows') push({ kind: 'careers' });
            if (draft.goal === 'discover') startDiscovery();
          },
        };
      case 'careers':
        return careersView;
      case 'career': {
        const career = findCareer(current.careerId);
        if (!career) return careersView;
        return {
          kind: 'career',
          career,
          choose: () => {
            if (career.published) push({ kind: 'reminder' }, { careerId: career.id });
          },
          back: pop,
          waitlistJoined: waitlist.isJoined(career.id),
          waitlistPending: waitlist.pendingCareerId === career.id,
          joinWaitlist: () => {
            waitlist.join(career);
          },
        };
      }
      case 'discovery':
        return discoveryView(current.index);
      case 'suggestions': {
        const suggestions = (draft.suggestions ?? []).flatMap((suggestion) => {
          const career = findCareer(suggestion.careerId);
          return career ? [{ career, reasons: suggestion.reasons }] : [];
        });
        if (suggestions.length === 0) return discoveryView(0);
        return {
          kind: 'suggestions',
          suggestions,
          open: openCareer,
          redo: () => {
            rewindTo((entry) => entry.kind === 'discovery' && entry.index === 0, {
              discoveryAnswers: {},
              suggestions: null,
            });
          },
          seeAll: () => {
            push({ kind: 'careers' });
          },
        };
      }
      case 'reminder':
        return { kind: 'reminder', reminder };
      case 'account':
        return { kind: 'account', account };
      case 'plan':
        return {
          kind: 'plan',
          continue: account.continueAfterPlan,
          finishing: account.finishing,
        };
    }
  }

  function discoveryView(rawIndex: number): OnboardingView {
    const index = Math.min(rawIndex, questions.length - 1);
    const question = questions[index];
    if (!question) return careersView;
    const isLast = index === questions.length - 1;
    const selected = draft.discoveryAnswers[question.id] ?? null;
    return {
      kind: 'discovery',
      question,
      index,
      total: questions.length,
      isLast,
      submitting: discovery.submitting,
      selected,
      select: (optionId) => {
        patch({ discoveryAnswers: { ...draft.discoveryAnswers, [question.id]: optionId } });
      },
      next: () => {
        if (!selected) return;
        if (!isLast) {
          push({ kind: 'discovery', index: index + 1 });
          return;
        }
        discovery.submit(orderedAnswers(questions, draft.discoveryAnswers));
      },
    };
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
      career: findCareer(draft.careerId),
      liveReminderTime: reminder.validTime,
    }),
    canGoBack: draft.history.length > 1 && !account.finishing,
    goBack: pop,
  };
}
