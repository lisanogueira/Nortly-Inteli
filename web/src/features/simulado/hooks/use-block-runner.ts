import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useCallback, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { RunningAttempt } from '../interfaces/simulado.interface';
import { simuladoKeys } from '../services/simulado.queries';
import { simuladoService } from '../services/simulado.service';
import { useCountdown } from './use-countdown';

export function useBlockRunner(attempt: RunningAttempt) {
  const { t } = useTranslation('simulado');
  const toast = useToast();
  const queryClient = useQueryClient();
  const [choices, setChoices] = useState<Record<string, number>>({});
  const [discardedId, setDiscardedId] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [currentIndex, setCurrentIndex] = useState(0);
  const { questions, number } = attempt.block;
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
    setCurrentIndex(Math.max(0, Math.min(lastIndex, index)));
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
      setChoices((current) => ({ ...current, [id]: choice }));
    },
    discardedId,
    toggleDiscard: (id: string) => {
      setDiscardedId((current) => (current === id ? null : id));
    },
    answered,
    expected: questions.length - 1,
    confirming,
    askConfirm: () => {
      setConfirming(true);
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
