import { useQuery } from '@tanstack/react-query';
import { teamQueries } from '../services/team.queries';

export function useTeam() {
  const query = useQuery(teamQueries.detail());
  const retry = () => void query.refetch();
  if (query.isPending) return { status: 'loading' } as const;
  if (query.isError) return { status: 'error', retry } as const;
  if (query.data.members.length === 0 && query.data.invites.length === 0)
    return { status: 'empty', retry } as const;
  return { status: 'success', data: query.data } as const;
}
