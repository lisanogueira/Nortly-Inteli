import { useQuery } from '@tanstack/react-query';
import { toApiError } from '@/shared/lib/api-error';
import { usersQueries } from '../services/users.queries';

export function useUserDetail(userId: string) {
  const query = useQuery(usersQueries.detail(userId));
  if (query.isPending) return { status: 'loading' as const };
  if (query.isError && toApiError(query.error).status === 404) return { status: 'empty' as const };
  if (query.isError) return { status: 'error' as const, retry: () => void query.refetch() };
  return { status: 'success' as const, item: query.data };
}
