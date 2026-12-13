import { useQuery } from '@tanstack/react-query';
import { useShellSummary, useGreeting } from '@/features/shell';
import type { Trail, TrailStage } from '../interfaces/trail.interface';
import { trailQueryOptions } from '../services/trail.queries';

export type TrailPageState =
  | { status: 'loading'; kicker: string }
  | { status: 'error'; kicker: string; retry: () => void }
  | { status: 'empty'; kicker: string; careerName: string }
  | {
      status: 'success';
      kicker: string;
      trail: Trail;
      stage: TrailStage;
    };

export function useTrailPage(): TrailPageState {
  const query = useQuery(trailQueryOptions());
  const summaryState = useShellSummary();
  const summary = summaryState.status === 'success' ? summaryState.summary : null;
  const name = summary?.user.name ?? '';
  const greeting = useGreeting(name);
  const kicker = greeting;

  if (query.isPending) return { status: 'loading', kicker };
  if (query.isError) {
    return {
      status: 'error',
      kicker,
      retry: () => {
        void query.refetch();
      },
    };
  }
  const { stage } = query.data;
  if (!stage || query.data.tasks.length === 0) {
    return { status: 'empty', kicker, careerName: query.data.career.name };
  }
  return { status: 'success', kicker, trail: query.data, stage };
}
