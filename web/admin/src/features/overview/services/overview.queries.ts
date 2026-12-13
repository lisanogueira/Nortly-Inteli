import { queryOptions } from '@tanstack/react-query';
import { overviewService } from './overview.service';

export const overviewQueries = {
  detail: () => queryOptions({ queryKey: ['admin-overview'], queryFn: overviewService.get }),
};
