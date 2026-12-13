export type TrailTaskStatus = 'done' | 'current' | 'locked';
export type ActivityLevelValue = 0 | 1 | 2 | 3;

export interface TrailTask {
  id: string;
  title: string;
  xp: number;
  minutes: number;
  status: TrailTaskStatus;
  failedLastAttempt: boolean;
}

export interface TrailStage {
  id: string;
  index: number;
  total: number;
  title: string;
  description: string;
  tasksDone: number;
  tasksTotal: number;
}

export interface TrailNextStage {
  index: number;
  bonusXp: number;
}

export interface Trail {
  career: { id: string; name: string };
  stage: TrailStage | null;
  nextStage: TrailNextStage | null;
  tasks: TrailTask[];
}

export interface TrailCareer {
  id: string;
  name: string;
  summary: string;
  totalStages: number;
  completedStages: number;
  active: boolean;
}

export interface TrailCompletion {
  career: { id: string; name: string };
  stagesCount: number;
  tasksCount: number;
}
