import { useQuery } from '@tanstack/react-query';
import type { Mentor } from '../interfaces/mentor.interface';
import { mentorsQueryOptions } from '../services/community.queries';

export type MentorsTabState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | { status: 'success'; mentors: Mentor[] };

export function useMentorsTab(): MentorsTabState {
  const query = useQuery(mentorsQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  if (query.data.length === 0) return { status: 'empty' };
  return { status: 'success', mentors: query.data };
}
