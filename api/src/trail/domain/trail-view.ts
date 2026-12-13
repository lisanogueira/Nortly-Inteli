import type { StageLike, TrailStateOf } from './trail-state';

export interface TrailViewStage extends StageLike {
  id: string;
  index: number;
  title: string;
  description: string;
  tasks: readonly {
    id: string;
    lineageId: string;
    title: string;
    xp: number;
    minutes: number;
  }[];
}

export interface TrailView {
  career: { id: string; name: string };
  stage: {
    id: string;
    index: number;
    total: number;
    title: string;
    description: string;
    tasksDone: number;
    tasksTotal: number;
  } | null;
  nextStage: { index: number; bonusXp: number } | null;
  tasks: {
    id: string;
    title: string;
    xp: number;
    minutes: number;
    status: 'done' | 'current' | 'locked';
    failedLastAttempt: boolean;
  }[];
}

export function trailView<S extends TrailViewStage>(
  career: { id: string; name: string; totalStages: number },
  state: TrailStateOf<S>,
  stageBonusXp: number,
): TrailView {
  const current = state.currentStage;
  const tasks = current?.tasks ?? [];
  return {
    career: { id: career.id, name: career.name },
    stage: current && {
      id: current.stage.id,
      index: current.stage.index,
      total: career.totalStages,
      title: current.stage.title,
      description: current.stage.description,
      tasksDone: tasks.filter((entry) => entry.status === 'done').length,
      tasksTotal: tasks.length,
    },
    nextStage:
      current && current.stage.index < career.totalStages
        ? { index: current.stage.index + 1, bonusXp: stageBonusXp }
        : null,
    tasks: tasks.map((entry) => ({
      id: entry.task.id,
      title: entry.task.title,
      xp: entry.task.xp,
      minutes: entry.task.minutes,
      status: entry.status,
      failedLastAttempt: entry.failedLastAttempt,
    })),
  };
}
