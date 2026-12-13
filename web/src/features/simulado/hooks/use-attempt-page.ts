import { useQuery } from '@tanstack/react-query';
import { isNotFoundError } from '@/shared/lib/api-error';
import type { Attempt } from '../interfaces/simulado.interface';
import { attemptQueryOptions } from '../services/simulado.queries';

export type AttemptPageState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; attempt: Attempt };

export function useAttemptPage(attemptId: string): AttemptPageState {
  const query = useQuery(attemptQueryOptions(attemptId));
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound' };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', attempt: query.data };
}
