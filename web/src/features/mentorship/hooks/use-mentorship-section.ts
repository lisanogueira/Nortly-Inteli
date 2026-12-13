import { useQuery } from '@tanstack/react-query';
import type { MentorshipState } from '../interfaces/mentorship.interface';
import { mentorshipStateQueryOptions } from '../services/mentorship.queries';

export type MentorshipSectionState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | {
      status: 'success';
      mentorship: MentorshipState;
    };

export function useMentorshipSection(): MentorshipSectionState {
  const query = useQuery(mentorshipStateQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return {
    status: 'success',
    mentorship: query.data,
  };
}
