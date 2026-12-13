import { ConflictError, NotFoundError } from '../common/app-error';
import type { TaskState, TrailState } from './trails';

export function requireOpenTask(state: TrailState, taskId: string): TaskState {
  const entry = state.stages
    .flatMap((stage) => stage.tasks)
    .find((candidate) => candidate.task.id === taskId);
  if (!entry) throw new NotFoundError('Task not found', 'task_not_found');
  if (entry.status === 'locked') throw new ConflictError('task_locked', 'Task is still locked');
  return entry;
}
