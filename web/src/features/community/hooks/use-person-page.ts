import { useQuery } from '@tanstack/react-query';
import { useNavigate } from '@tanstack/react-router';
import { isNotFoundError } from '@/shared/lib/api-error';
import type { PersonProfile } from '../interfaces/person.interface';
import { personQueryOptions } from '../services/community.queries';
import { useCommunityKickers } from './use-community-page';
import { useModeration, type ModerationView } from './use-moderation';

interface PersonPageShared {
  kicker: string;
  moderation: ModerationView;
}

export type PersonPageState =
  | ({ status: 'loading' } & PersonPageShared)
  | ({ status: 'error'; retry: () => void } & PersonPageShared)
  | ({ status: 'notFound' } & PersonPageShared)
  | ({ status: 'success'; profile: PersonProfile } & PersonPageShared);

export function usePersonPage(personId: string): PersonPageState {
  const navigate = useNavigate();
  const query = useQuery(personQueryOptions(personId));
  const { threadKicker } = useCommunityKickers();
  const moderation = useModeration({
    onBlocked: () => {
      void navigate({ to: '/comunidade' });
    },
  });
  const shared: PersonPageShared = { kicker: threadKicker, moderation };
  if (query.isPending) return { status: 'loading', ...shared };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound', ...shared };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
      ...shared,
    };
  }
  return { status: 'success', profile: query.data, ...shared };
}
