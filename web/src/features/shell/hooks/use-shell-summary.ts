import { useQuery } from '@tanstack/react-query';
import type { ShellSummary } from '../interfaces/summary.interface';
import { summaryQueryOptions } from '../services/summary.queries';

export type ShellSummaryState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; summary: ShellSummary };

export function useShellSummary(): ShellSummaryState {
  const query = useQuery(summaryQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', summary: query.data };
}
