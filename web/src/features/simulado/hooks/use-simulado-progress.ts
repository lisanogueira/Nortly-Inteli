import { useQuery } from '@tanstack/react-query';
import type { AreaResult, AttemptSummary } from '../interfaces/simulado.interface';
import { attemptQueryOptions, attemptsQueryOptions } from '../services/simulado.queries';

const maxAttempts = 6;
const weakestCount = 3;

function finishedInOrder(attempts: AttemptSummary[]): AttemptSummary[] {
  return attempts
    .filter((attempt) => attempt.score !== null)
    .slice(0, maxAttempts)
    .reverse();
}

function weakest(areas: AreaResult[]): AreaResult[] {
  return areas
    .filter((area) => area.total > 0)
    .sort((a, b) => a.correct / a.total - b.correct / b.total)
    .slice(0, weakestCount);
}

export function useSimuladoProgress() {
  const list = useQuery(attemptsQueryOptions());
  const attempts = finishedInOrder(list.data ?? []);
  const latestId = attempts.at(-1)?.id ?? '';
  const latest = useQuery({ ...attemptQueryOptions(latestId), enabled: latestId !== '' });
  const areas = latest.data?.status === 'finished' ? weakest(latest.data.report.areas) : [];
  return { loading: list.isPending, attempts, weakAreas: areas };
}
