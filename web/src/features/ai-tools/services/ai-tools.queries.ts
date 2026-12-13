import { queryOptions } from '@tanstack/react-query';
import { aiToolsService } from './ai-tools.service';

export const aiToolsKeys = {
  all: ['ai-tools'] as const,
  usage: () => [...aiToolsKeys.all, 'usage'] as const,
  latestResume: () => [...aiToolsKeys.all, 'resume', 'latest'] as const,
};

export function aiUsageQueryOptions() {
  return queryOptions({
    queryKey: aiToolsKeys.usage(),
    queryFn: () => aiToolsService.usage(),
  });
}

export function latestResumeQueryOptions() {
  return queryOptions({
    queryKey: aiToolsKeys.latestResume(),
    queryFn: () => aiToolsService.latestResume(),
  });
}
