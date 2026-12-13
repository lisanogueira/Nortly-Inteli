import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { summaryKeys } from '@/features/shell';
import { ApiError } from '@/shared/lib/api-error';
import { useToast } from '@/shared/ui/toast-context';
import type {
  InterviewAnswer,
  InterviewQuestion,
  InterviewResult,
} from '../interfaces/ai-tools.interface';
import { aiToolsKeys } from '../services/ai-tools.queries';
import { aiToolsService } from '../services/ai-tools.service';
import { useAnswerTimer } from './use-answer-timer';
import { useMicrophone } from './use-microphone';

type InterviewStep = 'intro' | 'preparation' | 'permission' | 'denied' | 'session' | 'discarded';

const defaultMaxSeconds = 90;

export type InterviewView =
  | { kind: 'intro'; start: () => void }
  | { kind: 'preparation'; next: () => void; back: () => void }
  | { kind: 'permission'; requesting: boolean; allow: () => void; back: () => void }
  | { kind: 'denied'; requesting: boolean; retry: () => void; back: () => void }
  | {
      kind: 'session';
      question: InterviewQuestion;
      index: number;
      total: number;
      remainingSeconds: number;
      level: number;
      send: () => void;
      repeat: () => void;
    }
  | { kind: 'processing' }
  | { kind: 'failure'; retry: () => void; exit: () => void }
  | { kind: 'result'; result: InterviewResult; conclude: () => void }
  | { kind: 'discarded'; result: InterviewResult };

export function useInterviewFlow(): InterviewView {
  const { t } = useTranslation('aiTools');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const microphone = useMicrophone();
  const [step, setStep] = useState<InterviewStep>('intro');
  const [index, setIndex] = useState(0);
  const [repeats, setRepeats] = useState(0);
  const [answers, setAnswers] = useState<InterviewAnswer[]>([]);

  const start = useMutation({
    mutationFn: () => aiToolsService.startInterview(),
    onSuccess: () => {
      setIndex(0);
      setRepeats(0);
      setAnswers([]);
      setStep('session');
    },
    onError: (error) => {
      microphone.release();
      setStep('intro');
      if (error instanceof ApiError && error.code === 'ai_limit_reached') {
        void queryClient.invalidateQueries({ queryKey: aiToolsKeys.usage() });
        return;
      }
      toast.error(t('interview.startError'));
    },
  });

  const complete = useMutation({
    mutationFn: (finalAnswers: InterviewAnswer[]) => {
      if (!start.data) throw new Error('Entrevista sem sessão');
      return aiToolsService.completeInterview(start.data.id, finalAnswers);
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: aiToolsKeys.usage() });
      void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
    },
  });

  const session = start.data;
  const questions = session?.questions ?? [];
  const question = questions[Math.min(index, Math.max(0, questions.length - 1))];
  const inSession = step === 'session' && complete.isIdle && question !== undefined;
  const timer = useAnswerTimer(
    session?.maxAnswerSeconds ?? defaultMaxSeconds,
    inSession && session ? `${session.id}:${index}:${repeats}` : null,
    () => {
      submitAnswer(true);
    },
  );

  function submitAnswer(autoSent: boolean) {
    if (!question || !complete.isIdle) return;
    const nextAnswers = [
      ...answers,
      {
        questionId: question.id,
        durationSeconds: Math.round(timer.elapsedSeconds),
        autoSent,
        repeats,
      },
    ];
    setAnswers(nextAnswers);
    setRepeats(0);
    if (index >= questions.length - 1) {
      microphone.release();
      complete.mutate(nextAnswers);
      return;
    }
    setIndex(index + 1);
  }

  async function requestMicrophone() {
    const granted = await microphone.request();
    if (!granted) {
      setStep('denied');
      return;
    }
    start.mutate();
  }

  const requesting = microphone.status === 'requesting' || start.isPending;
  const back = () => {
    microphone.release();
    setStep('intro');
  };

  if (step === 'discarded' && complete.data) return { kind: 'discarded', result: complete.data };
  if (complete.data) {
    return {
      kind: 'result',
      result: complete.data,
      conclude: () => {
        setStep('discarded');
      },
    };
  }
  if (complete.isPending) return { kind: 'processing' };
  if (complete.isError) {
    return {
      kind: 'failure',
      retry: () => {
        complete.mutate(answers);
      },
      exit: () => {
        if (session) void aiToolsService.discardInterview(session.id).catch(() => undefined);
        void navigate({ to: '/ia' });
      },
    };
  }
  if (inSession) {
    return {
      kind: 'session',
      question,
      index,
      total: questions.length,
      remainingSeconds: timer.remainingSeconds,
      level: microphone.level,
      send: () => {
        submitAnswer(false);
      },
      repeat: () => {
        setRepeats(repeats + 1);
      },
    };
  }
  if (step === 'preparation') {
    return {
      kind: 'preparation',
      next: () => {
        setStep('permission');
      },
      back,
    };
  }
  if (step === 'permission' || step === 'denied') {
    const allow = () => {
      void requestMicrophone();
    };
    if (step === 'denied') return { kind: 'denied', requesting, retry: allow, back };
    return { kind: 'permission', requesting, allow, back };
  }
  return {
    kind: 'intro',
    start: () => {
      setStep('preparation');
    },
  };
}
