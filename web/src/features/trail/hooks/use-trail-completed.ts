import { useQuery } from '@tanstack/react-query';
import { ApiError } from '@/shared/lib/api-error';
import { useShellSummary } from '@/features/shell';
import type { TrailCompletion } from '../interfaces/trail.interface';
import { trailCompletionQueryOptions } from '../services/trail.queries';

export type TrailCompletedState =
  | { status: 'loading' }
  | { status: 'notCompleted' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      userName: string;
      completion: TrailCompletion;
      aiMonthlyLimit: number;
    };

export function useTrailCompleted(): TrailCompletedState {
  const query = useQuery(trailCompletionQueryOptions());
  const summaryState = useShellSummary();
  if (query.isPending) return { status: 'loading' };
  if (query.error instanceof ApiError && query.error.code === 'trail_not_completed') {
    return { status: 'notCompleted' };
  }
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const summary = summaryState.status === 'success' ? summaryState.summary : null;
  return {
    status: 'success',
    userName: summary?.user.name ?? '',
    completion: query.data,
    aiMonthlyLimit: summary?.plan.aiMonthlyLimit ?? 1,
  };
}
