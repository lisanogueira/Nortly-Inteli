import { useQuery } from '@tanstack/react-query';
import type { AiUsage } from '../interfaces/ai-tools.interface';
import { aiUsageQueryOptions } from '../services/ai-tools.queries';

export type AiUsageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; usage: AiUsage };

export function useAiUsage(): AiUsageState {
  const query = useQuery(aiUsageQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', usage: query.data };
}
