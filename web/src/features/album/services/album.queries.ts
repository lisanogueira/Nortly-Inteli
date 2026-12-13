import { queryOptions } from '@tanstack/react-query';
import { albumService } from './album.service';

export const albumKeys = {
  all: ['album'] as const,
};

export function albumQueryOptions() {
  return queryOptions({ queryKey: albumKeys.all, queryFn: () => albumService.get() });
}
