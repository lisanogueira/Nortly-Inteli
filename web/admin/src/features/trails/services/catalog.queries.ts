import { queryOptions } from '@tanstack/react-query';
import { catalogService } from './catalog.service';

export const catalogQueries = {
  careers: () =>
    queryOptions({
      queryKey: ['admin-trails', 'catalog', 'careers'],
      queryFn: catalogService.careers,
    }),
  career: (careerId: string) =>
    queryOptions({
      queryKey: ['admin-trails', 'catalog', 'career', careerId],
      queryFn: () => catalogService.career(careerId),
    }),
};
