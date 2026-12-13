import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authKeys } from '@/features/auth';
import { trailKeys } from '@/features/trail';
import { isNotFoundError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type {
  AnswerCheck,
  QuizAnswer,
  QuizQuestion,
  QuizResult,
  TaskDetail,
} from '../interfaces/task.interface';
import { taskService } from '../services/task.service';

export type QuizStep = 'reading' | 'quiz' | 'result';

export interface QuizView {
  kind: 'quiz';
  question: QuizQuestion;
  index: number;
  total: number;
  progressPercent: number;
  selectedOptionId: string | null;
  check: AnswerCheck | null;
  checking: boolean;
  checkFailed: boolean;
  isLast: boolean;
  select: (optionId: string) => void;
  verify: () => void;
  advance: () => void;
}

export interface ResultView {
  kind: 'result';
  result: QuizResult;
  retry: () => void;
  reread: () => void;
}

export interface SubmitErrorView {
  kind: 'submitError';
  sending: boolean;
  resend: () => void;
}

export interface ReadingView {
  kind: 'reading';
  startQuiz: () => void;
}

export type TaskView = ReadingView | QuizView | ResultView | SubmitErrorView;

export function useQuizFlow(task: TaskDetail): TaskView {
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const toast = useToast();
  const { t } = useTranslation('task');
  const [step, setStep] = useState<QuizStep>('reading');
  const [index, setIndex] = useState(0);
  const [selectedOptionId, setSelectedOptionId] = useState<string | null>(null);
  const [answers, setAnswers] = useState<QuizAnswer[]>([]);

  const check = useMutation({
    mutationFn: (answer: QuizAnswer) => taskService.check(task.id, answer),
  });
  const complete = useMutation({
    mutationFn: (finalAnswers: QuizAnswer[]) => taskService.complete(task.id, finalAnswers),
    onSuccess: () => {
      setStep('result');
      void queryClient.invalidateQueries({
        predicate: (query) => query.queryKey[0] !== authKeys.all[0],
      });
    },
    onError: (error) => {
      if (!isNotFoundError(error)) return;
      void queryClient.invalidateQueries({ queryKey: trailKeys.all });
      toast.error(t('outdated'));
      void navigate({ to: '/' });
    },
  });

  function restartQuiz() {
    setIndex(0);
    setSelectedOptionId(null);
    setAnswers([]);
    check.reset();
    complete.reset();
  }

  if (step === 'reading') {
    return {
      kind: 'reading',
      startQuiz: () => {
        restartQuiz();
        setStep('quiz');
      },
    };
  }

  if (step === 'result' && complete.data) {
    return {
      kind: 'result',
      result: complete.data,
      retry: () => {
        restartQuiz();
        setStep('quiz');
      },
      reread: () => {
        restartQuiz();
        setStep('reading');
      },
    };
  }

  if (complete.isError || complete.isPending) {
    return {
      kind: 'submitError',
      sending: complete.isPending,
      resend: () => {
        complete.mutate(answers);
      },
    };
  }

  const total = task.questions.length;
  const question = task.questions[Math.min(index, total - 1)];
  if (!question) throw new Error(`Tarefa ${task.id} sem perguntas`);
  const isLast = index >= total - 1;

  return {
    kind: 'quiz',
    question,
    index,
    total,
    progressPercent: ((index + (check.data ? 1 : 0)) / total) * 100,
    selectedOptionId,
    check: check.data ?? null,
    checking: check.isPending,
    checkFailed: check.isError,
    isLast,
    select: (optionId) => {
      if (check.data) return;
      setSelectedOptionId(optionId);
    },
    verify: () => {
      if (!selectedOptionId) return;
      check.mutate({ questionId: question.id, optionId: selectedOptionId });
    },
    advance: () => {
      if (!selectedOptionId) return;
      const nextAnswers = [...answers, { questionId: question.id, optionId: selectedOptionId }];
      setAnswers(nextAnswers);
      check.reset();
      setSelectedOptionId(null);
      if (isLast) {
        complete.mutate(nextAnswers);
        return;
      }
      setIndex(index + 1);
    },
  };
}
