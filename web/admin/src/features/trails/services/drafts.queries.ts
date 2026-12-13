import { queryOptions } from '@tanstack/react-query';
import { draftsService } from './drafts.service';

export const draftsQueries = {
  detail: (draftId: string) =>
    queryOptions({
      queryKey: ['admin-trails', 'drafts', 'detail', draftId],
      queryFn: () => draftsService.get(draftId),
      staleTime: Infinity,
      refetchOnWindowFocus: false,
    }),
  preview: (draftId: string) =>
    queryOptions({
      queryKey: ['admin-trails', 'drafts', 'preview', draftId],
      queryFn: () => draftsService.preview(draftId),
      staleTime: 0,
      gcTime: 0,
    }),
};
