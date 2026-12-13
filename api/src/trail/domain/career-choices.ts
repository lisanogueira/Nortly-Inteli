import type { TaskProgress } from './task-progress';

export interface CareerChoiceSource {
  id: string;
  name: string;
  published: boolean;
  summary: string;
  totalStages: number;
  revisionId: string | null;
  stages: readonly { tasks: readonly { lineageId: string }[] }[];
}

export interface CareerChoice {
  id: string;
  name: string;
  summary: string;
  totalStages: number;
  completedStages: number;
  active: boolean;
}

export function careerChoices(
  careers: readonly CareerChoiceSource[],
  activeCareerId: string,
  progress: ReadonlyMap<string, TaskProgress>,
): CareerChoice[] {
  return careers
    .filter(
      (career) => career.revisionId !== null && (career.published || career.id === activeCareerId),
    )
    .map((career) => ({
      id: career.id,
      name: career.name,
      summary: career.summary,
      totalStages: career.totalStages,
      completedStages: career.stages.filter(
        (stage) =>
          stage.tasks.length > 0 &&
          stage.tasks.every((task) => progress.get(task.lineageId)?.passed === true),
      ).length,
      active: career.id === activeCareerId,
    }));
}
