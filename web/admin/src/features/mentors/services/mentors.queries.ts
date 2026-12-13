import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { mentorsService } from './mentors.service';
import type { MentorListFilters } from '../interfaces/mentor.interface';
export const mentorsQueries = {
  list: (filters: MentorListFilters) =>
    infiniteQueryOptions({
      queryKey: ['admin-mentors', 'list', filters],
      queryFn: ({ pageParam }) => mentorsService.list(filters, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (page) => page.nextCursor,
    }),
  detail: (id: string) =>
    queryOptions({ queryKey: ['admin-mentors', id], queryFn: () => mentorsService.detail(id) }),
};
