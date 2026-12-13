import { useQuery } from '@tanstack/react-query';
import type { ProfileOverview, StickerShelf } from '../interfaces/profile.interface';
import { profileOverviewQueryOptions, stickerShelfQueryOptions } from '../services/profile.queries';

export type ProfilePageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; profile: ProfileOverview; stickers: StickerShelf | null };

export function useProfilePage(): ProfilePageState {
  const query = useQuery(profileOverviewQueryOptions());
  const stickers = useQuery(stickerShelfQueryOptions());
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', profile: query.data, stickers: stickers.data ?? null };
}
