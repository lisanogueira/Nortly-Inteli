import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { useState } from 'react';
import type { MentorTrail } from '../interfaces/mentorship.interface';
import {
  mentorTrailQueryOptions,
  mentorshipStateQueryOptions,
} from '../services/mentorship.queries';

export type TrailPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'locked'; goToVerification: () => void }
  | {
      status: 'success';
      trail: MentorTrail | null;
      editing: boolean;
      startEditing: () => void;
      finishEditing: () => void;
    };

export function useTrailPage(): TrailPageState {
  const navigate = useNavigate();
  const mentorship = useQuery(mentorshipStateQueryOptions());
  const trail = useQuery(mentorTrailQueryOptions());
  const [editing, setEditing] = useState(false);

  if (mentorship.isPending || trail.isPending) return { status: 'loading' };
  if (mentorship.isError || trail.isError) {
    return {
      status: 'error',
      retry: () => {
        void mentorship.refetch();
        void trail.refetch();
      },
    };
  }
  if (mentorship.data.status !== 'verified') {
    return {
      status: 'locked',
      goToVerification: () => {
        void navigate({ to: '/perfil/mentoria' });
      },
    };
  }
  return {
    status: 'success',
    trail: trail.data.trail,
    editing,
    startEditing: () => {
      setEditing(true);
    },
    finishEditing: () => {
      setEditing(false);
    },
  };
}
