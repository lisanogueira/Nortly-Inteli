import type { DraftDocument } from '../interfaces/draft.interface';

export interface ImportImpact {
  kept: number;
  added: number;
  removed: number;
}

function originIdsOf(document: DraftDocument): (string | null)[] {
  return document.stages.flatMap((stage) => [
    stage.originId ?? null,
    ...stage.tasks.map((task) => task.originId ?? null),
  ]);
}

function nonNull(ids: (string | null)[]): string[] {
  return ids.filter((id): id is string => id !== null);
}

export function importImpact(current: DraftDocument, incoming: DraftDocument): ImportImpact {
  const incomingIds = originIdsOf(incoming);
  const keptIds = new Set(nonNull(incomingIds));
  const kept = nonNull(incomingIds).length;
  const removed = nonNull(originIdsOf(current)).filter((id) => !keptIds.has(id)).length;
  return { kept, added: incomingIds.length - kept, removed };
}

export function needsImportConfirmation(impact: ImportImpact): boolean {
  return impact.added > impact.kept;
}
