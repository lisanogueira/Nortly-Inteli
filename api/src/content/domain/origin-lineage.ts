import type { CareerDraftDocument, DraftIssue } from './career-document';

export interface OriginLineage {
  stages: ReadonlyMap<string, string>;
  tasks: ReadonlyMap<string, string>;
}

export const noOrigins: OriginLineage = { stages: new Map(), tasks: new Map() };

type Path = (string | number)[];

function originIssue(
  path: Path,
  originId: string | null | undefined,
  known: ReadonlyMap<string, string>,
  seen: Set<string>,
): DraftIssue | null {
  if (originId === undefined) {
    return {
      path,
      code: 'origin_required',
      message: 'Declare the originId or null for a new item',
    };
  }
  if (originId === null) return null;
  if (!known.has(originId)) {
    return { path, code: 'origin_not_found', message: 'The originId is not in the base revision' };
  }
  if (seen.has(originId)) {
    return { path, code: 'origin_duplicated', message: 'The originId was already used' };
  }
  seen.add(originId);
  return null;
}

export function originIssues(
  document: CareerDraftDocument,
  origins: OriginLineage | null,
): DraftIssue[] {
  if (origins === null) return [];
  const issues: DraftIssue[] = [];
  const seenStages = new Set<string>();
  const seenTasks = new Set<string>();
  const collect = (issue: DraftIssue | null): void => {
    if (issue) issues.push(issue);
  };
  for (const [stageIndex, stage] of document.stages.entries()) {
    const stagePath: Path = ['stages', stageIndex];
    collect(originIssue([...stagePath, 'originId'], stage.originId, origins.stages, seenStages));
    for (const [taskIndex, task] of stage.tasks.entries()) {
      collect(
        originIssue(
          [...stagePath, 'tasks', taskIndex, 'originId'],
          task.originId,
          origins.tasks,
          seenTasks,
        ),
      );
    }
  }
  return issues;
}
