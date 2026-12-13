import { useQuery } from '@tanstack/react-query';
import { useAdminSession } from '@admin/features/auth';
import { withMissingMetrics } from '../domain/founder-metrics';
import { overviewQueries } from '../services/overview.queries';

export function useOverview() {
  const query = useQuery(overviewQueries.detail());
  const { session } = useAdminSession();
  const isFounder = session?.role === 'founder';
  const retry = () => void query.refetch();
  if (query.isPending) return { status: 'loading' } as const;
  if (query.isError) return { status: 'error', retry } as const;
  if (query.data.queues.length === 0) return { status: 'empty', retry } as const;
  return {
    status: 'success',
    isFounder,
    data: { ...query.data, metrics: withMissingMetrics(query.data.metrics, isFounder) },
  } as const;
}
