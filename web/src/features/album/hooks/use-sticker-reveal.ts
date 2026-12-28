import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouterState } from '@tanstack/react-router';
import { useEffect, useState } from 'react';
import type { Sticker, StickerId } from '../interfaces/album.interface';
import { albumKeys, albumQueryOptions } from '../services/album.queries';
import { albumService } from '../services/album.service';
import { useShareSticker } from './use-share-sticker';

export function useStickerReveal() {
  const queryClient = useQueryClient();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const query = useQuery({ ...albumQueryOptions(), refetchOnWindowFocus: true });
  const [dismissed, setDismissed] = useState<StickerId[]>([]);
  const share = useShareSticker();
  const markSeen = useMutation({
    mutationFn: (stickerId: StickerId) => albumService.markSeen(stickerId),
    onSuccess: (album) => {
      queryClient.setQueryData(albumKeys.all, album);
    },
  });

  useEffect(() => {
    void queryClient.invalidateQueries({ queryKey: albumKeys.all });
  }, [pathname, queryClient]);

  useEffect(
    () =>
      queryClient.getMutationCache().subscribe((event) => {
        if (event.type !== 'updated' || event.action.type !== 'success') return;
        void queryClient.invalidateQueries({ queryKey: albumKeys.all });
      }),
    [queryClient],
  );

  const pending: Sticker[] =
    query.data?.stickers.filter((sticker) => sticker.isNew && !dismissed.includes(sticker.id)) ??
    [];
  const current = pending[0] ?? null;
  const pendingIds = pending.map((sticker) => sticker.id).join(',');

  const dismiss = () => {
    if (!current) return;
    setDismissed((list) => [...list, current.id]);
    markSeen.mutate(current.id);
  };

  const dismissAll = () => {
    const ids = pending.map((sticker) => sticker.id);
    setDismissed((list) => [...list, ...ids]);
    for (const id of ids) void albumService.markSeen(id);
    void queryClient.invalidateQueries({ queryKey: albumKeys.all });
  };

  useEffect(() => {
    if (!current) return;
    const ids = pendingIds.split(',') as StickerId[];
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setDismissed((list) => [...list, ...ids]);
      for (const id of ids) void albumService.markSeen(id);
    };
    window.addEventListener('keydown', onKey);
    return () => {
      window.removeEventListener('keydown', onKey);
    };
  }, [current, pendingIds]);

  return {
    current,
    pending,
    dismissAll,
    loading: query.isPending || query.isFetching,
    remaining: Math.max(0, pending.length - 1),
    dismiss,
    share: () => {
      if (!current) return;
      const { id } = current;
      dismiss();
      share.open(id);
    },
    shareController: share,
  };
}

export type StickerRevealController = ReturnType<typeof useStickerReveal>;
