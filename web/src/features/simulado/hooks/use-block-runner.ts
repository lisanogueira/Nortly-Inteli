import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { RunningAttempt } from '../interfaces/simulado.interface';
import { simuladoKeys } from '../services/simulado.queries';
import { simuladoService } from '../services/simulado.service';
import { useCountdown } from './use-countdown';

interface BlockDraft {
  choices: Record<string, number>;
  discardedId: string | null;
  currentIndex: number;
}

const emptyDraft: BlockDraft = { choices: {}, discardedId: null, currentIndex: 0 };

function draftKey(attemptId: string, block: number): string {
  return `nortly-simulado-draft:${attemptId}:${String(block)}`;
}

function isDraft(value: unknown): value is BlockDraft {
  if (typeof value !== 'object' || value === null) return false;
  const draft = value as Partial<BlockDraft>;
  return (
    typeof draft.choices === 'object' &&
    (draft.discardedId === null || typeof draft.discardedId === 'string') &&
    typeof draft.currentIndex === 'number'
  );
}

function readDraft(key: string, questionIds: string[]): BlockDraft {
  try {
    const parsed: unknown = JSON.parse(localStorage.getItem(key) ?? 'null');
    if (!isDraft(parsed)) return emptyDraft;
    const choices = Object.fromEntries(
      Object.entries(parsed.choices).filter(
        ([id, choice]) => questionIds.includes(id) && typeof choice === 'number',
      ),
    );
    const discardedId =
      parsed.discardedId !== null && questionIds.includes(parsed.discardedId)
        ? parsed.discardedId
        : null;
    const currentIndex = Math.max(0, Math.min(questionIds.length - 1, parsed.currentIndex));
    return { choices, discardedId, currentIndex };
  } catch {
    return emptyDraft;
  }
}

function writeDraft(key: string, draft: BlockDraft) {
  try {
    localStorage.setItem(key, JSON.stringify(draft));
  } catch {
    return;
  }
}

function clearDraft(key: string) {
  try {
    localStorage.removeItem(key);
  } catch {
    return;
  }
}

export function useBlockRunner(attempt: RunningAttempt) {
  const { t } = useTranslation('simulado');
  const toast = useToast();
  const queryClient = useQueryClient();
  const { questions, number } = attempt.block;
  const key = draftKey(attempt.id, number);
  const [draft, setDraft] = useState<BlockDraft>(() =>
    readDraft(
      key,
      questions.map((question) => question.id),
    ),
  );
  const [confirming, setConfirming] = useState(false);
  const { choices, discardedId, currentIndex } = draft;
  const update = (change: (current: BlockDraft) => BlockDraft) => {
    setDraft((current) => {
      const next = change(current);
      writeDraft(key, next);
      return next;
    });
  };
  const submit = useMutation({
    mutationFn: () =>
      simuladoService.submit(
        attempt.id,
        number,
        questions.map((question) => ({
          questionId: question.id,
          choice: question.id === discardedId ? null : (choices[question.id] ?? null),
        })),
        discardedId,
      ),
    onSuccess: (next) => {
      clearDraft(key);
      queryClient.setQueryData(simuladoKeys.attempt(attempt.id), next);
      void queryClient.invalidateQueries({ queryKey: simuladoKeys.list() });
      setConfirming(false);
      window.scrollTo({ top: 0 });
    },
    onError: () => {
      toast.error(t('errors.submit'));
    },
  });
  const expire = useCallback(() => {
    void queryClient.invalidateQueries({ queryKey: simuladoKeys.attempt(attempt.id) });
  }, [queryClient, attempt.id]);
  const remainingMs = useCountdown(attempt.deadlineAt, expire);
  const answered = questions.filter(
    (question) => question.id !== discardedId && choices[question.id] !== undefined,
  ).length;
  const lastIndex = questions.length - 1;
  const goTo = (index: number) => {
    setConfirming(false);
    update((current) => ({
      ...current,
      currentIndex: Math.max(0, Math.min(lastIndex, index)),
    }));
  };
  return {
    number,
    currentIndex,
    isLastQuestion: currentIndex === lastIndex,
    goTo,
    next: () => {
      goTo(currentIndex + 1);
    },
    previous: () => {
      goTo(currentIndex - 1);
    },
    total: attempt.block.total,
    questions,
    remainingMs,
    choiceOf: (id: string) => choices[id] ?? null,
    choose: (id: string, choice: number) => {
      update((current) => ({ ...current, choices: { ...current.choices, [id]: choice } }));
    },
    discardedId,
    toggleDiscard: (id: string) => {
      update((current) => ({
        ...current,
        discardedId: current.discardedId === id ? null : id,
      }));
    },
    answered: Math.min(answered, questions.length - 1),
    expected: questions.length - 1,
    confirming,
    askConfirm: () => {
      setConfirming(true);
      requestAnimationFrame(() => {
        document
          .getElementById('simulado-confirm')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' });
      });
    },
    cancelConfirm: () => {
      setConfirming(false);
    },
    submit: () => {
      submit.mutate();
    },
    submitting: submit.isPending,
  };
}

export type BlockRunner = ReturnType<typeof useBlockRunner>;
