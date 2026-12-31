import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import { isComplete, phases } from '../domain/phases';
import type {
  Challenge,
  GroupRole,
  Indicator,
  Session,
  SessionInput,
} from '../interfaces/project-lab.interface';
import { catalogQueryOptions, projectLabKeys } from '../services/project-lab.queries';
import { projectLabService } from '../services/project-lab.service';
import { usePhaseTimer, type PhaseTimer } from './use-phase-timer';

export type SessionStage = 'roteiro' | 'avaliacao' | 'resultado';

export interface ChallengeSession {
  challenge: Challenge;
  indicators: Indicator[];
  stage: SessionStage;
  role: GroupRole;
  setRole: (role: GroupRole) => void;
  phaseIndex: number;
  timer: PhaseTimer;
  nextPhase: () => void;
  ratings: Record<string, number>;
  rate: (indicatorId: string, value: number) => void;
  reflection: string;
  setReflection: (value: string) => void;
  complete: boolean;
  submit: () => void;
  saving: boolean;
  result: Session | null;
}

export type ChallengeSessionState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'not-found' }
  | ({ status: 'success' } & ChallengeSession);

export function useChallengeSession(challengeId: string): ChallengeSessionState {
  const { t } = useTranslation('projectLab');
  const toast = useToast();
  const queryClient = useQueryClient();
  const catalog = useQuery(catalogQueryOptions());
  const [role, setRole] = useState<GroupRole>('facilitador');
  const [phaseIndex, setPhaseIndex] = useState(0);
  const [stage, setStage] = useState<SessionStage>('roteiro');
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [reflection, setReflection] = useState('');
  const timer = usePhaseTimer((phases[phaseIndex]?.minutes ?? 5) * 60);
  const save = useMutation({
    mutationFn: (input: SessionInput) => projectLabService.save(input),
    onSuccess: () => {
      setStage('resultado');
      void queryClient.invalidateQueries({ queryKey: projectLabKeys.sessions() });
    },
    onError: () => {
      toast.error(t('errors.save'));
    },
  });
  if (catalog.isPending) return { status: 'loading' };
  if (catalog.isError) {
    return {
      status: 'error',
      retry: () => {
        void catalog.refetch();
      },
    };
  }
  const challenge = catalog.data.challenges.find((candidate) => candidate.id === challengeId);
  if (!challenge) return { status: 'not-found' };
  const indicators = catalog.data.indicators.map((indicator) =>
    role === 'solo' ? { ...indicator, text: indicator.soloText } : indicator,
  );
  const complete = isComplete(
    ratings,
    indicators.map((indicator) => indicator.id),
  );
  return {
    status: 'success',
    challenge,
    indicators,
    stage,
    role,
    setRole,
    phaseIndex,
    timer,
    nextPhase: () => {
      timer.reset();
      if (phaseIndex + 1 < phases.length) setPhaseIndex(phaseIndex + 1);
      else setStage('avaliacao');
    },
    ratings,
    rate: (indicatorId, value) => {
      setRatings((previous) => ({ ...previous, [indicatorId]: value }));
    },
    reflection,
    setReflection,
    complete,
    submit: () => {
      if (!complete) return;
      save.mutate({ challengeId: challenge.id, role, ratings, reflection });
    },
    saving: save.isPending,
    result: save.data ?? null,
  };
}
