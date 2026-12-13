import { useQuery } from '@tanstack/react-query';
import type { PlanOverview } from '../interfaces/plan.interface';
import { planQueryOptions } from '../services/plan.queries';

export type PlanPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; plan: PlanOverview };

export function usePlanPage(): PlanPageState {
  const query = useQuery(planQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', plan: query.data };
}
