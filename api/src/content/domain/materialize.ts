import type { CareerDraftDocument } from './career-document';
import type { OriginLineage } from './origin-lineage';

export interface StageRow {
  id: string;
  lineageId: string;
  careerId: string;
  revisionId: string;
  index: number;
  title: string;
  description: string;
}

export interface TaskRow {
  id: string;
  lineageId: string;
  stageId: string;
  position: number;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
}

export interface QuestionRow {
  id: string;
  taskId: string;
  position: number;
  prompt: string;
  correctOptionId: string;
  explanation: string;
}

export interface OptionRow {
  id: string;
  questionId: string;
  position: number;
  label: string;
}

export interface MaterialRow {
  id: string;
  stageId: string;
  position: number;
  title: string;
  kind: 'video' | 'course' | 'article';
  durationMinutes: number;
  source: string;
  price: 'free' | 'paid';
  affiliate: boolean;
  url: string;
  partnerId: string | null;
}

export interface CertificationRow {
  id: string;
  stageId: string;
  position: number;
  name: string;
  issuer: string;
  price: 'free' | 'paid';
  url: string;
}

export interface RecommendationRow {
  id: string;
  stageId: string;
  mentorId: string;
  materialTitle: string;
  quote: string;
}

export interface MaterializedRows {
  stages: StageRow[];
  tasks: TaskRow[];
  questions: QuestionRow[];
  options: OptionRow[];
  materials: MaterialRow[];
  certifications: CertificationRow[];
  recommendations: RecommendationRow[];
}

function inheritedLineage(
  known: ReadonlyMap<string, string>,
  originId: string | null | undefined,
  ownId: string,
): string {
  return (originId ? known.get(originId) : undefined) ?? ownId;
}

export function materializeDocument(
  document: CareerDraftDocument,
  careerId: string,
  revisionId: string,
  newId: () => string,
  origins: OriginLineage,
): MaterializedRows {
  const rows: MaterializedRows = {
    stages: [],
    tasks: [],
    questions: [],
    options: [],
    materials: [],
    certifications: [],
    recommendations: [],
  };
  for (const [stageOffset, stage] of document.stages.entries()) {
    const stageId = newId();
    rows.stages.push({
      id: stageId,
      lineageId: inheritedLineage(origins.stages, stage.originId, stageId),
      careerId,
      revisionId,
      index: stageOffset + 1,
      title: stage.title,
      description: stage.description,
    });
    for (const [taskOffset, task] of stage.tasks.entries()) {
      const taskId = newId();
      rows.tasks.push({
        id: taskId,
        lineageId: inheritedLineage(origins.tasks, task.originId, taskId),
        stageId,
        position: taskOffset + 1,
        title: task.title,
        topic: task.topic,
        headline: task.headline,
        xp: task.xp,
        minutes: task.minutes,
        readingMinutes: task.readingMinutes,
        reading: [...task.reading],
        mentorId: task.mentorId,
      });
      for (const [questionOffset, question] of task.questions.entries()) {
        const questionId = newId();
        const optionIds = question.options.map(() => newId());
        const correctIndex = question.options.findIndex((option) => option.correct);
        rows.questions.push({
          id: questionId,
          taskId,
          position: questionOffset + 1,
          prompt: question.prompt,
          correctOptionId: optionIds[correctIndex] ?? '',
          explanation: question.explanation,
        });
        for (const [optionOffset, option] of question.options.entries()) {
          rows.options.push({
            id: optionIds[optionOffset] ?? '',
            questionId,
            position: optionOffset + 1,
            label: option.label,
          });
        }
      }
    }
    for (const [offset, material] of stage.materials.entries()) {
      rows.materials.push({ id: newId(), stageId, position: offset + 1, ...material });
    }
    for (const [offset, certification] of stage.certifications.entries()) {
      rows.certifications.push({ id: newId(), stageId, position: offset + 1, ...certification });
    }
    if (stage.recommendation) {
      rows.recommendations.push({ id: newId(), stageId, ...stage.recommendation });
    }
  }
  return rows;
}
