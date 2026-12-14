import { initialRevisionId, initialRevisionNumber } from '../content/domain/initial-revision';
import type { Prisma } from './generated/prisma/client';
import { seedCareers } from './seed-careers';
import type { SeedResources, SeedStage, SeedTask } from './seed-content-types';
import { seedDiscovery } from './seed-discovery';
import { inteliResources, inteliTasks } from './seed-inteli';
import { seedInterviews } from './seed-interviews';
import type { SeedMentor } from './seed-mentors';
import type { Tx } from './tx';

interface ContentRows {
  careers: Prisma.CareerCreateManyInput[];
  revisions: Prisma.CatalogRevisionCreateManyInput[];
  stages: Prisma.StageCreateManyInput[];
  tasks: Prisma.TaskCreateManyInput[];
  questions: Prisma.QuestionCreateManyInput[];
  options: Prisma.QuestionOptionCreateManyInput[];
  materials: Prisma.MaterialCreateManyInput[];
  certifications: Prisma.CertificationCreateManyInput[];
  recommendations: Prisma.StageRecommendationCreateManyInput[];
}

export function tasksOf(stage: SeedStage): SeedTask[] {
  return inteliTasks[stage.id] ?? [];
}

export function resourcesOf(stage: SeedStage): SeedResources {
  return inteliResources(stage);
}

function addTask(
  rows: ContentRows,
  stageId: string,
  task: SeedTask,
  position: number,
  mentorId: string | null,
) {
  rows.tasks.push({
    id: task.id,
    lineageId: task.id,
    stageId,
    position,
    title: task.title,
    topic: task.topic,
    headline: task.headline,
    xp: task.xp,
    minutes: task.minutes,
    readingMinutes: task.readingMinutes,
    reading: task.reading,
    mentorId: task.mentored ? mentorId : null,
  });
  for (const [questionIndex, question] of task.questions.entries()) {
    rows.questions.push({
      id: question.id,
      taskId: task.id,
      position: questionIndex + 1,
      prompt: question.prompt,
      correctOptionId: `${question.id}-o${question.correctIndex + 1}`,
      explanation: question.explanation,
    });
    for (const [optionIndex, label] of question.labels.entries()) {
      rows.options.push({
        id: `${question.id}-o${optionIndex + 1}`,
        questionId: question.id,
        position: optionIndex + 1,
        label,
      });
    }
  }
}

function addResources(
  rows: ContentRows,
  stageId: string,
  resources: SeedResources,
  mentorId: string | null,
) {
  for (const [position, material] of resources.materials.entries()) {
    rows.materials.push({ ...material, stageId, position: position + 1 });
  }
  for (const [position, certification] of resources.certifications.entries()) {
    rows.certifications.push({ ...certification, stageId, position: position + 1 });
  }
  if (mentorId === null) return;
  rows.recommendations.push({
    id: `${stageId}-recommendation`,
    stageId,
    mentorId,
    ...resources.recommendation,
  });
}

function buildRows(mentors: SeedMentor[], publishedAt: Date): ContentRows {
  const rows: ContentRows = {
    careers: [],
    revisions: [],
    stages: [],
    tasks: [],
    questions: [],
    options: [],
    materials: [],
    certifications: [],
    recommendations: [],
  };
  let stageCounter = 0;
  for (const [careerIndex, career] of seedCareers.entries()) {
    rows.careers.push({
      id: career.id,
      name: career.name,
      published: career.published,
      summary: career.summary,
      dayToDay: career.dayToDay,
      totalStages: career.totalStages,
      position: careerIndex + 1,
    });
    const revisionId = career.stages.length > 0 ? initialRevisionId(career.id) : null;
    if (revisionId) {
      rows.revisions.push({
        id: revisionId,
        careerId: career.id,
        number: initialRevisionNumber,
        summary: career.summary,
        dayToDay: career.dayToDay,
        totalStages: career.totalStages,
        status: 'published',
        publishedAt,
      });
    }
    for (const [stageOffset, stage] of career.stages.entries()) {
      const stageIndex = stageOffset + 1;
      const mentorId = mentors[stageCounter % Math.max(mentors.length, 1)]?.id ?? null;
      stageCounter += 1;
      rows.stages.push({
        id: stage.id,
        lineageId: stage.id,
        careerId: career.id,
        revisionId: initialRevisionId(career.id),
        index: stageIndex,
        title: stage.title,
        description: stage.description,
      });
      for (const [taskOffset, task] of tasksOf(stage).entries()) {
        addTask(rows, stage.id, task, taskOffset + 1, mentorId);
      }
      addResources(rows, stage.id, resourcesOf(stage), mentorId);
    }
  }
  return rows;
}

export async function refreshCatalogTexts(tx: Tx): Promise<number> {
  let updated = 0;
  for (const task of Object.values(inteliTasks).flat()) {
    const result = await tx.task.updateMany({
      where: { lineageId: task.id },
      data: { reading: task.reading, readingMinutes: task.readingMinutes },
    });
    updated += result.count;
    for (const question of task.questions) {
      await tx.question.updateMany({
        where: { id: question.id },
        data: { prompt: question.prompt, explanation: question.explanation },
      });
      for (const [optionIndex, label] of question.labels.entries()) {
        await tx.questionOption.updateMany({
          where: { id: `${question.id}-o${String(optionIndex + 1)}` },
          data: { label },
        });
      }
    }
  }
  return updated;
}

export async function seedCatalog(tx: Tx): Promise<void> {
  await seedContent(tx, []);
}

export async function seedContent(tx: Tx, mentors: SeedMentor[]): Promise<void> {
  const rows = buildRows(mentors, new Date());
  await tx.career.createMany({ data: rows.careers, skipDuplicates: true });
  await tx.catalogRevision.createMany({ data: rows.revisions, skipDuplicates: true });
  for (const revision of rows.revisions) {
    await tx.career.updateMany({
      where: { id: revision.careerId, currentRevisionId: null },
      data: { currentRevisionId: revision.id },
    });
  }
  await tx.stage.createMany({ data: rows.stages, skipDuplicates: true });
  await tx.task.createMany({ data: rows.tasks, skipDuplicates: true });
  await tx.question.createMany({ data: rows.questions, skipDuplicates: true });
  await tx.questionOption.createMany({ data: rows.options, skipDuplicates: true });
  await tx.material.createMany({ data: rows.materials, skipDuplicates: true });
  await tx.certification.createMany({ data: rows.certifications, skipDuplicates: true });
  await tx.stageRecommendation.createMany({ data: rows.recommendations, skipDuplicates: true });
  await seedDiscovery(tx);
  await seedInterviews(tx);
}
