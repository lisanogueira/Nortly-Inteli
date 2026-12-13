import { queryOptions } from '@tanstack/react-query';
import { taskService } from './task.service';

export const taskKeys = {
  all: ['task'] as const,
  detail: (taskId: string) => [...taskKeys.all, taskId] as const,
};

export function taskQueryOptions(taskId: string) {
  return queryOptions({
    queryKey: taskKeys.detail(taskId),
    queryFn: () => taskService.get(taskId),
  });
}
