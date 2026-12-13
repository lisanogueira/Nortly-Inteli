import { infiniteQueryOptions, queryOptions } from '@tanstack/react-query';
import { minimumSearchLength } from '../schemas/user.schema';
import { usersService } from './users.service';
import type { UserListFilters } from '../interfaces/user.interface';

export const usersQueries = {
  list: (filters: UserListFilters) => {
    const effective = {
      ...filters,
      q: filters.q.trim().length >= minimumSearchLength ? filters.q.trim() : '',
    };
    return infiniteQueryOptions({
      queryKey: ['admin-users', 'list', effective],
      queryFn: ({ pageParam }) => usersService.list(effective, pageParam),
      initialPageParam: null as string | null,
      getNextPageParam: (page) => page.nextCursor,
    });
  },
  detail: (id: string) =>
    queryOptions({ queryKey: ['admin-users', id], queryFn: () => usersService.detail(id) }),
};
