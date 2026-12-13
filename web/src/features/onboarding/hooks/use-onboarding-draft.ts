import { useState } from 'react';
import type { OnboardingDraft, OnboardingStep } from '../interfaces/onboarding-step.interface';
import { phoneSchema } from '../schemas/onboarding-forms.schema';
import { onboardingDraftSchema } from '../schemas/onboarding.schema';

const storageKey = 'nortly-onboarding-draft';
const oauthPhoneStorageKey = 'nortly-oauth-onboarding-phone';

function readOAuthPhone(): string {
  try {
    return window.sessionStorage.getItem(oauthPhoneStorageKey) ?? '';
  } catch {
    return '';
  }
}

function initialDraft(nickname: string): OnboardingDraft {
  return {
    history: [{ kind: 'nickname' }],
    nickname,
    phone: '',
    level: null,
    startingPoint: null,
    goal: null,
    discoveryAnswers: {},
    suggestions: null,
    careerId: null,
    reminderTime: null,
  };
}

function resumableHistory(
  history: OnboardingStep[],
  phone: string,
  hasSession: boolean,
): OnboardingStep[] {
  if (!phoneSchema.safeParse(phone).success) return [{ kind: 'nickname' }];
  if (!hasSession && history.at(-1)?.kind === 'plan') return history.slice(0, -1);
  return history;
}

function readDraft(nickname: string, hasSession: boolean): OnboardingDraft {
  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return initialDraft(nickname);
    const parsed = onboardingDraftSchema.safeParse(JSON.parse(raw));
    if (parsed.success) {
      const phone = readOAuthPhone();
      return {
        ...parsed.data,
        phone,
        history: resumableHistory(parsed.data.history, phone, hasSession),
      };
    }
  } catch {
    return initialDraft(nickname);
  }
  return initialDraft(nickname);
}

function writeDraft(draft: OnboardingDraft): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify({ ...draft, phone: '' }));
  } catch {
    return;
  }
}

export function clearDraft(): void {
  try {
    window.localStorage.removeItem(storageKey);
  } catch {
    return;
  }
  try {
    window.sessionStorage.removeItem(oauthPhoneStorageKey);
  } catch {
    return;
  }
}

export type DraftPatch = Partial<Omit<OnboardingDraft, 'history'>>;

export function useOnboardingDraft(defaultNickname: string, hasSession: boolean) {
  const [draft, setDraft] = useState(() => readDraft(defaultNickname, hasSession));

  function commit(mutate: (current: OnboardingDraft) => OnboardingDraft) {
    setDraft((current) => {
      const next = mutate(current);
      writeDraft(next);
      return next;
    });
  }

  return {
    draft,
    patch: (changes: DraftPatch) => {
      commit((current) => ({ ...current, ...changes }));
    },
    push: (step: OnboardingStep, changes: DraftPatch = {}) => {
      commit((current) => ({ ...current, ...changes, history: [...current.history, step] }));
    },
    rewindTo: (isTarget: (step: OnboardingStep) => boolean, changes: DraftPatch = {}) => {
      commit((current) => {
        const index = current.history.findIndex(isTarget);
        const history = index >= 0 ? current.history.slice(0, index + 1) : current.history;
        return { ...current, ...changes, history };
      });
    },
    setHistory: (history: OnboardingStep[], changes: DraftPatch = {}) => {
      commit((current) => ({ ...current, ...changes, history }));
    },
    pop: () => {
      commit((current) =>
        current.history.length > 1
          ? { ...current, history: current.history.slice(0, -1) }
          : current,
      );
    },
  };
}
