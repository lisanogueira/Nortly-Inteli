import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useTranslation } from 'react-i18next';
import { useToast } from '@/shared/ui/toast-context';
import type { AttemptSummary } from '../interfaces/simulado.interface';
import { attemptsQueryOptions, simuladoKeys } from '../services/simulado.queries';
import { simuladoService } from '../services/simulado.service';

export type SimuladoHomeState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      attempts: AttemptSummary[];
      running: AttemptSummary | undefined;
      start: () => void;
      starting: boolean;
    };

export function useSimuladoHome(): SimuladoHomeState {
  const { t } = useTranslation('simulado');
  const toast = useToast();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const query = useQuery(attemptsQueryOptions());
  const start = useMutation({
    mutationFn: () => simuladoService.start(),
    onSuccess: (attempt) => {
      queryClient.setQueryData(simuladoKeys.attempt(attempt.id), attempt);
      void queryClient.invalidateQueries({ queryKey: simuladoKeys.list() });
      void navigate({ to: '/simulado/$attemptId', params: { attemptId: attempt.id } });
    },
    onError: () => {
      toast.error(t('errors.start'));
    },
  });
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return {
    status: 'success',
    attempts: query.data,
    running: query.data.find((attempt) => attempt.finishedAt === null),
    start: () => {
      start.mutate();
    },
    starting: start.isPending,
  };
}
