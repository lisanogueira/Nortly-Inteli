import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { authKeys } from '@/features/auth';
import { useToast } from '@/shared/ui/toast-context';
import type { TimerCompletion } from '../interfaces/progress.interface';
import { progressQueryOptions } from '../services/progress.queries';
import { progressService } from '../services/progress.service';
import { useTimerClock } from './use-timer-clock';

const defaultTimerMinutes = 15;

export interface ActiveTimerView {
  kind: 'active';
  remainingSeconds: number;
  remainingRatio: number;
  paused: boolean;
  autoPaused: boolean;
  confirmOpen: boolean;
  pause: () => void;
  resume: () => void;
  requestEnd: () => void;
  cancelEnd: () => void;
  confirmEnd: () => void;
}

export type StudyTimerView =
  | { kind: 'loading' }
  | { kind: 'error'; retry: () => void }
  | { kind: 'idle'; streakDays: number; countedToday: boolean; start: () => void }
  | ActiveTimerView
  | { kind: 'sending' }
  | { kind: 'submitError'; resend: () => void }
  | { kind: 'completed'; result: TimerCompletion; again: () => void };

export interface StudyTimerState {
  minutes: number;
  view: StudyTimerView;
}

export function useStudyTimer(): StudyTimerState {
  const { t } = useTranslation('progress');
  const toast = useToast();
  const queryClient = useQueryClient();
  const query = useQuery(progressQueryOptions());
  const [confirmOpen, setConfirmOpen] = useState(false);
  const minutes = query.data?.timerMinutes ?? defaultTimerMinutes;
  const totalSeconds = minutes * 60;

  const complete = useMutation({
    mutationFn: (activeSeconds: number) => progressService.completeTimer(activeSeconds),
    onSuccess: () => {
      void queryClient.invalidateQueries({
        predicate: (candidate) => candidate.queryKey[0] !== authKeys.all[0],
      });
    },
    onError: () => {
      toast.error(t('studyTimer.submitToast'));
    },
  });

  const clock = useTimerClock(totalSeconds, (activeSeconds) => {
    setConfirmOpen(false);
    complete.mutate(activeSeconds);
  });

  const withMinutes = (view: StudyTimerView): StudyTimerState => ({ minutes, view });

  if (clock.phase === 'finished') {
    if (complete.isSuccess) {
      return withMinutes({
        kind: 'completed',
        result: complete.data,
        again: () => {
          complete.reset();
          clock.reset();
        },
      });
    }
    if (complete.isError) {
      return withMinutes({
        kind: 'submitError',
        resend: () => {
          complete.mutate(totalSeconds);
        },
      });
    }
    return withMinutes({ kind: 'sending' });
  }

  if (clock.phase === 'running' || clock.phase === 'paused') {
    return withMinutes({
      kind: 'active',
      remainingSeconds: clock.remainingSeconds,
      remainingRatio: clock.remainingRatio,
      paused: clock.phase === 'paused',
      autoPaused: clock.autoPaused,
      confirmOpen,
      pause: clock.pause,
      resume: clock.resume,
      requestEnd: () => {
        setConfirmOpen(true);
      },
      cancelEnd: () => {
        setConfirmOpen(false);
      },
      confirmEnd: () => {
        setConfirmOpen(false);
        clock.reset();
      },
    });
  }

  if (query.isPending) return withMinutes({ kind: 'loading' });
  if (query.isError) {
    return withMinutes({
      kind: 'error',
      retry: () => {
        void query.refetch();
      },
    });
  }
  return withMinutes({
    kind: 'idle',
    streakDays: query.data.streak.current,
    countedToday: query.data.streak.countedToday,
    start: clock.start,
  });
}
