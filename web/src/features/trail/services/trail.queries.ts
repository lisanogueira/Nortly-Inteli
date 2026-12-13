import { queryOptions } from '@tanstack/react-query';
import { trailService } from './trail.service';

export const trailKeys = {
  all: ['trail'] as const,
  completion: ['trail', 'completion'] as const,
  careers: ['trail', 'careers'] as const,
  stage: (stageId: string) => ['trail', 'stage', stageId] as const,
};

export function trailQueryOptions() {
  return queryOptions({ queryKey: trailKeys.all, queryFn: () => trailService.get() });
}

export function trailCompletionQueryOptions() {
  return queryOptions({
    queryKey: trailKeys.completion,
    queryFn: () => trailService.completion(),
  });
}

export function stageQueryOptions(stageId: string) {
  return queryOptions({
    queryKey: trailKeys.stage(stageId),
    queryFn: () => trailService.stage(stageId),
  });
}

export function trailCareersQueryOptions() {
  return queryOptions({
    queryKey: trailKeys.careers,
    queryFn: () => trailService.careers(),
  });
}
