import type { DraftIssue } from '../content/domain/career-document';
import { publishIssues } from '../content/domain/publishable';
import {
  revisionToDraft,
  type RevisionSource,
  type RevisionSourceStage,
} from '../content/domain/revision-to-draft';
import { seedCareers } from './seed-careers';
import { resourcesOf, tasksOf } from './seed-content';
import type { SeedCareer, SeedStage } from './seed-content-types';

const placeholderMentorId = 'seed-mentor';

export interface SeedCatalogIssue {
  careerId: string;
  issues: DraftIssue[];
}

function stageSource(stage: SeedStage, index: number): RevisionSourceStage {
  const resources = resourcesOf(stage, index);
  return {
    id: stage.id,
    title: stage.title,
    description: stage.description,
    tasks: tasksOf(stage, index).map((task) => ({
      id: task.id,
      title: task.title,
      topic: task.topic,
      headline: task.headline,
      xp: task.xp,
      minutes: task.minutes,
      readingMinutes: task.readingMinutes,
      reading: task.reading,
      mentorId: null,
      questions: task.questions.map((question) => ({
        id: question.id,
        prompt: question.prompt,
        explanation: question.explanation,
        correctOptionId: `${question.id}-o${question.correctIndex + 1}`,
        options: question.labels.map((label, position) => ({
          id: `${question.id}-o${position + 1}`,
          label,
        })),
      })),
    })),
    materials: resources.materials.map((material) => ({ ...material, partnerId: null })),
    certifications: resources.certifications.map((certification) => ({ ...certification })),
    recommendation: { mentorId: placeholderMentorId, ...resources.recommendation },
  };
}

function careerSource(career: SeedCareer): RevisionSource {
  return {
    summary: career.summary,
    dayToDay: career.dayToDay,
    stages: career.stages.map((stage, offset) => stageSource(stage, offset + 1)),
  };
}

export function seedCatalogIssues(
  careers: readonly SeedCareer[] = seedCareers,
): SeedCatalogIssue[] {
  const found: SeedCatalogIssue[] = [];
  for (const career of careers) {
    if (career.stages.length === 0) continue;
    const issues = publishIssues(revisionToDraft(careerSource(career)));
    if (issues.length > 0) found.push({ careerId: career.id, issues });
  }
  return found;
}

export function assertSeedCatalogPublishable(careers?: readonly SeedCareer[]): void {
  const found = seedCatalogIssues(careers);
  if (found.length === 0) return;
  const lines = found.flatMap(({ careerId, issues }) =>
    issues.map((issue) => `${careerId} ${issue.path.join('.')} ${issue.code}`),
  );
  throw new Error(`Seed catalog breaks the publish rules:\n${lines.join('\n')}`);
}
