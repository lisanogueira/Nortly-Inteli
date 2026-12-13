import { useEffect } from 'react';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { summaryKeys } from '@/features/shell';
import { trailKeys } from '@/features/trail';
import { isNotFoundError } from '@/shared/lib/api-error';
import type { TaskDetail } from '../interfaces/task.interface';
import { taskQueryOptions } from '../services/task.queries';
import { useQuizFlow, type TaskView } from './use-quiz-flow';

export type TaskPageState =
  | { status: 'loading' }
  | { status: 'error'; retry: () => void }
  | { status: 'notFound' }
  | { status: 'locked'; task: TaskDetail }
  | { status: 'success'; task: TaskDetail };

export function useTaskPage(taskId: string): TaskPageState {
  const queryClient = useQueryClient();
  const query = useQuery(taskQueryOptions(taskId));
  const notFound = query.isError && isNotFoundError(query.error);
  useEffect(() => {
    if (!notFound) return;
    void queryClient.invalidateQueries({ queryKey: trailKeys.all });
    void queryClient.invalidateQueries({ queryKey: summaryKeys.all });
  }, [notFound, queryClient]);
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
  if (query.data.status === 'locked') return { status: 'locked', task: query.data };
  return { status: 'success', task: query.data };
}

export function useTaskView(task: TaskDetail): TaskView {
  return useQuizFlow(task);
}
