import { queryOptions } from '@tanstack/react-query';
import { projectLabService } from './project-lab.service';

export const projectLabKeys = {
  all: ['project-lab'] as const,
  catalog: () => [...projectLabKeys.all, 'catalog'] as const,
  sessions: () => [...projectLabKeys.all, 'sessions'] as const,
};

export function catalogQueryOptions() {
  return queryOptions({
    queryKey: projectLabKeys.catalog(),
    queryFn: () => projectLabService.catalog(),
    staleTime: Infinity,
  });
}

export function sessionsQueryOptions() {
  return queryOptions({
    queryKey: projectLabKeys.sessions(),
    queryFn: () => projectLabService.sessions(),
  });
}
