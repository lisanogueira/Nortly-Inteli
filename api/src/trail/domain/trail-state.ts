import type { TaskProgress } from './task-progress';

export type TaskStatus = 'done' | 'current' | 'locked';

export interface StageLike {
  tasks: readonly { id: string; lineageId: string }[];
}

export type TaskOf<S extends StageLike> = S['tasks'][number];

export interface TaskStateOf<S extends StageLike> {
  task: TaskOf<S>;
  status: TaskStatus;
  failedLastAttempt: boolean;
  perfect: boolean;
}

export interface StageStateOf<S extends StageLike> {
  stage: S;
  tasks: TaskStateOf<S>[];
  done: boolean;
}

export interface TrailStateOf<S extends StageLike> {
  stages: StageStateOf<S>[];
  currentStage: StageStateOf<S> | null;
  nextTask: TaskOf<S> | null;
  completed: boolean;
}

export interface CareerLike<S extends StageLike> {
  totalStages: number;
  stages: readonly S[];
}

export function buildTrailState<S extends StageLike>(
  career: CareerLike<S>,
  progress: ReadonlyMap<string, TaskProgress>,
): TrailStateOf<S> {
  let opened = false;
  const stages = career.stages.map((stage): StageStateOf<S> => {
    const tasks = stage.tasks.map((task): TaskStateOf<S> => {
      const known = progress.get(task.lineageId);
      const passed = known?.passed ?? false;
      const status: TaskStatus = passed ? 'done' : opened ? 'locked' : 'current';
      if (!passed) opened = true;
      return {
        task,
        status,
        failedLastAttempt: known?.failedLastAttempt ?? false,
        perfect: known?.perfect ?? false,
      };
    });
    return { stage, tasks, done: tasks.length > 0 && tasks.every((t) => t.status === 'done') };
  });
  const pending = stages.find((stage) => stage.tasks.some((task) => task.status !== 'done'));
  const nextTask = stages.flatMap((stage) => stage.tasks).find((task) => task.status === 'current');
  return {
    stages,
    currentStage: pending ?? stages.at(-1) ?? null,
    nextTask: nextTask?.task ?? null,
    completed:
      stages.length > 0 &&
      stages.length === career.totalStages &&
      stages.every((stage) => stage.done),
  };
}
