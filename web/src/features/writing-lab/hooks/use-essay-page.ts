import { useQuery } from '@tanstack/react-query';
import type { Essay } from '../interfaces/writing-lab.interface';
import { isNotFoundError } from '@/shared/lib/api-error';
import { essayQueryOptions } from '../services/writing-lab.queries';

export type EssayPageState =
  | { status: 'loading' }
  | { status: 'notFound' }
  | { status: 'error'; retry: () => void }
  | { status: 'success'; essay: Essay };

export function useEssayPage(essayId: string): EssayPageState {
  const query = useQuery(essayQueryOptions(essayId));
  if (query.isPending) return { status: 'loading' };
  if (query.isError) {
    if (isNotFoundError(query.error)) return { status: 'notFound' };
    return {
      status: 'error',
      retry: () => {
        void query.refetch();
      },
    };
  }
  return { status: 'success', essay: query.data };
}
