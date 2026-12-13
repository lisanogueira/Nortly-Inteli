import { queryOptions } from '@tanstack/react-query';
import { writingLabService } from './writing-lab.service';

export const writingLabKeys = {
  all: ['writing-lab'] as const,
  prompts: () => [...writingLabKeys.all, 'prompts'] as const,
  essays: () => [...writingLabKeys.all, 'essays'] as const,
  essay: (id: string) => [...writingLabKeys.all, 'essay', id] as const,
};

export function promptsQueryOptions() {
  return queryOptions({
    queryKey: writingLabKeys.prompts(),
    queryFn: () => writingLabService.prompts(),
    staleTime: Infinity,
  });
}

export function essaysQueryOptions() {
  return queryOptions({
    queryKey: writingLabKeys.essays(),
    queryFn: () => writingLabService.essays(),
  });
}

export function essayQueryOptions(id: string) {
  return queryOptions({
    queryKey: writingLabKeys.essay(id),
    queryFn: () => writingLabService.essay(id),
  });
}
