import { useQuery } from '@tanstack/react-query';
import { settingsQueries } from '../services/settings.queries';

export function useSettings() {
  const query = useQuery(settingsQueries.detail());
  const retry = () => void query.refetch();
  if (query.isPending) return { status: 'loading' } as const;
  if (query.isError) return { status: 'error', retry } as const;
  return { status: 'success', data: query.data } as const;
}
