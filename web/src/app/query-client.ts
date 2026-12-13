import { QueryClient } from '@tanstack/react-query';
import { isNotFoundError } from '@/shared/lib/api-error';

export function createQueryClient(): QueryClient {
  return new QueryClient({
    defaultOptions: {
      queries: {
        staleTime: 30_000,
        retry: (failureCount, error) => !isNotFoundError(error) && failureCount < 1,
        refetchOnWindowFocus: false,
      },
    },
  });
}
