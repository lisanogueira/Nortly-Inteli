import { http } from '@/shared/lib/http';
import type { Album, StickerId } from '../interfaces/album.interface';
import { albumSchema, shareResultSchema } from '../schemas/album.schema';

const retiredStickers: readonly StickerId[] = ['resume', 'interview'];

function visible(album: Album): Album {
  const stickers = album.stickers.filter((sticker) => !retiredStickers.includes(sticker.id));
  return {
    stickers,
    unlockedCount: stickers.filter((sticker) => sticker.unlocked).length,
    total: stickers.length,
  };
}

export const albumService = {
  async get(): Promise<Album> {
    const { data } = await http.get<unknown>('/album');
    return visible(albumSchema.parse(data));
  },
  async share(stickerId: StickerId, text: string): Promise<string> {
    const { data } = await http.post<unknown>(`/album/stickers/${stickerId}/share`, { text });
    return shareResultSchema.parse(data).postId;
  },
  async markSeen(stickerId: StickerId): Promise<Album> {
    const { data } = await http.post<unknown>(`/album/stickers/${stickerId}/seen`);
    return visible(albumSchema.parse(data));
  },
};
