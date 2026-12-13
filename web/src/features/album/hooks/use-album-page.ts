import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useState } from 'react';
import type { Album, Sticker, StickerGroup, StickerId } from '../interfaces/album.interface';
import { useShareSticker, type ShareStickerController } from './use-share-sticker';
import { albumKeys, albumQueryOptions } from '../services/album.queries';
import { albumService } from '../services/album.service';

export interface StickerSection {
  group: StickerGroup;
  stickers: Sticker[];
}

export type AlbumPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'empty' }
  | {
      status: 'success';
      album: Album;
      sections: StickerSection[];
      selected: Sticker | null;
      open: (stickerId: StickerId) => void;
      close: () => void;
      share: ShareStickerController;
      startShare: (sticker: Sticker) => void;
    };

const groupOrder: StickerGroup[] = ['habit', 'study', 'community', 'ai'];

export function useAlbumPage(): AlbumPageState {
  const queryClient = useQueryClient();
  const query = useQuery(albumQueryOptions());
  const [selectedId, setSelectedId] = useState<StickerId | null>(null);
  const share = useShareSticker();
  const markSeen = useMutation({
    mutationFn: (stickerId: StickerId) => albumService.markSeen(stickerId),
    onSuccess: (album) => {
      queryClient.setQueryData(albumKeys.all, album);
    },
  });

  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  const album = query.data;
  if (album.stickers.length === 0) return { status: 'empty' };
  return {
    status: 'success',
    album,
    sections: groupOrder.map((group) => ({
      group,
      stickers: album.stickers.filter((sticker) => sticker.group === group),
    })),
    selected: album.stickers.find((sticker) => sticker.id === selectedId) ?? null,
    open: (stickerId) => {
      setSelectedId(stickerId);
    },
    close: () => {
      const sticker = album.stickers.find((candidate) => candidate.id === selectedId);
      if (sticker?.isNew) markSeen.mutate(sticker.id);
      setSelectedId(null);
    },
    share,
    startShare: (sticker) => {
      if (sticker.isNew) markSeen.mutate(sticker.id);
      setSelectedId(null);
      share.open(sticker.id);
    },
  };
}
