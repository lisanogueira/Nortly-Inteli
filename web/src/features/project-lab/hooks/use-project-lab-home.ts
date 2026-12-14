import { useQuery } from '@tanstack/react-query';
import type { Challenge, Session } from '../interfaces/project-lab.interface';
import { catalogQueryOptions, sessionsQueryOptions } from '../services/project-lab.queries';

export type ProjectLabHomeState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; challenges: Challenge[]; sessions: Session[] };

export function useProjectLabHome(): ProjectLabHomeState {
  const catalog = useQuery(catalogQueryOptions());
  const sessions = useQuery(sessionsQueryOptions());
  if (catalog.isPending || sessions.isPending) return { status: 'loading' };
  if (catalog.isError || sessions.isError) {
    return {
      status: 'error',
      retry: () => {
        void catalog.refetch();
        void sessions.refetch();
      },
    };
  }
  return { status: 'success', challenges: catalog.data.challenges, sessions: sessions.data };
}
