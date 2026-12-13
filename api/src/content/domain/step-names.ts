import type { CareerDraftDocument, DraftStage } from './career-document';

function emptyStage(title: string): DraftStage {
  return {
    originId: null,
    title,
    description: '',
    tasks: [],
    materials: [],
    certifications: [],
    recommendation: null,
  };
}

function declareOrigins(stage: DraftStage): DraftStage {
  return {
    ...stage,
    originId: stage.originId ?? null,
    tasks: stage.tasks.map((task) => ({ ...task, originId: task.originId ?? null })),
  };
}

export function applyStepNames(
  document: CareerDraftDocument,
  steps: readonly string[],
): CareerDraftDocument {
  const stages = document.stages.map((stage, index) => {
    const name = steps[index];
    return name === undefined ? stage : { ...stage, title: name };
  });
  const extra = steps.slice(document.stages.length).map(emptyStage);
  return { ...document, stages: [...stages, ...extra].map(declareOrigins) };
}
