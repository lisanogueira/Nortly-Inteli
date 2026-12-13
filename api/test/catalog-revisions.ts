import { initialRevisionId } from '../src/content/domain/initial-revision';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';
import { testMentor, testQuiz } from './catalog-data';

export interface SecondRevision {
  revisionId: string;
  stageId: string;
  taskId: string;
}

export interface SecondRevisionOptions {
  careerId?: string;
  makeCurrent?: boolean;
}

export async function publishSecondRevisionWith(
  database: DatabaseService,
  options: SecondRevisionOptions = {},
): Promise<SecondRevision> {
  const careerId = options.careerId ?? 'eixo-prova';
  const revisionId = `${careerId}-revision-2`;
  const stageId = `${careerId}-v2-s1`;
  const taskId = `${careerId}-v2-t1`;
  await database.transaction(async (tx) => {
    await tx.catalogRevision.create({
      data: {
        id: revisionId,
        careerId,
        number: 2,
        summary: 'Resumo da revisão 2',
        dayToDay: ['Rotina nova'],
        totalStages: 1,
        status: options.makeCurrent === false ? 'superseded' : 'published',
        basedOnRevisionId: initialRevisionId(careerId),
        publishedAt: new Date(),
      },
    });
    await tx.stage.create({
      data: {
        id: stageId,
        lineageId: stageId,
        careerId,
        revisionId,
        index: 1,
        title: 'Etapa da revisão 2',
        description: 'Descrição da revisão 2',
      },
    });
    await tx.task.create({
      data: {
        id: taskId,
        lineageId: taskId,
        stageId,
        position: 1,
        title: 'Tarefa da revisão 2',
        topic: 'Tópico',
        headline: 'Headline',
        xp: 30,
        minutes: 6,
        readingMinutes: 3,
        reading: ['Leitura'],
        mentorId: testMentor.id,
      },
    });
    for (const [questionIndex, question] of testQuiz(taskId).entries()) {
      await tx.question.create({
        data: {
          id: question.id,
          taskId,
          position: questionIndex + 1,
          prompt: question.prompt,
          correctOptionId: question.correctOptionId,
          explanation: question.explanation,
          options: {
            create: question.options.map((option, optionIndex) => ({
              id: option.id,
              position: optionIndex + 1,
              label: option.label,
            })),
          },
        },
      });
    }
    await tx.stageRecommendation.create({
      data: {
        id: `${stageId}-recommendation`,
        stageId,
        mentorId: testMentor.id,
        materialTitle: 'Material revisão 2',
        quote: 'Citação da revisão 2',
      },
    });
    if (options.makeCurrent === false) return;
    await tx.catalogRevision.update({
      where: { id: initialRevisionId(careerId) },
      data: { status: 'superseded' },
    });
    await tx.career.update({
      where: { id: careerId },
      data: {
        currentRevisionId: revisionId,
        summary: 'Resumo da revisão 2',
        dayToDay: ['Rotina nova'],
        totalStages: 1,
      },
    });
  });
  return { revisionId, stageId, taskId };
}

export function publishSecondRevision(
  testApp: TestApp,
  options: SecondRevisionOptions = {},
): Promise<SecondRevision> {
  return publishSecondRevisionWith(testApp.app.get(DatabaseService), options);
}

export interface RevisionSpecTask {
  id: string;
  lineageId: string;
  xp: number;
}

export interface RevisionSpecStage {
  id: string;
  lineageId: string;
  tasks: RevisionSpecTask[];
}

export interface RevisionSpec {
  careerId: string;
  number: number;
  stages: RevisionSpecStage[];
}

export async function publishRevisionWith(
  database: DatabaseService,
  spec: RevisionSpec,
): Promise<void> {
  const revisionId = `${spec.careerId}-revision-${spec.number}`;
  await database.transaction(async (tx) => {
    const career = await tx.career.findUniqueOrThrow({ where: { id: spec.careerId } });
    await tx.catalogRevision.create({
      data: {
        id: revisionId,
        careerId: spec.careerId,
        number: spec.number,
        summary: `Resumo da revisão ${spec.number}`,
        dayToDay: ['Rotina'],
        totalStages: spec.stages.length,
        status: 'published',
        basedOnRevisionId: career.currentRevisionId,
        publishedAt: new Date(),
      },
    });
    for (const [stageOffset, stage] of spec.stages.entries()) {
      await tx.stage.create({
        data: {
          id: stage.id,
          lineageId: stage.lineageId,
          careerId: spec.careerId,
          revisionId,
          index: stageOffset + 1,
          title: `Etapa ${stage.id}`,
          description: `Descrição ${stage.id}`,
        },
      });
      for (const [taskOffset, task] of stage.tasks.entries()) {
        await tx.task.create({
          data: {
            id: task.id,
            lineageId: task.lineageId,
            stageId: stage.id,
            position: taskOffset + 1,
            title: `Tarefa ${task.id}`,
            topic: `Tópico ${task.id}`,
            headline: `Headline ${task.id}`,
            xp: task.xp,
            minutes: 6,
            readingMinutes: 3,
            reading: [`Leitura ${task.id}`],
            mentorId: null,
          },
        });
        for (const [questionIndex, question] of testQuiz(task.id).entries()) {
          await tx.question.create({
            data: {
              id: question.id,
              taskId: task.id,
              position: questionIndex + 1,
              prompt: question.prompt,
              correctOptionId: question.correctOptionId,
              explanation: question.explanation,
              options: {
                create: question.options.map((option, optionIndex) => ({
                  id: option.id,
                  position: optionIndex + 1,
                  label: option.label,
                })),
              },
            },
          });
        }
      }
    }
    if (career.currentRevisionId) {
      await tx.catalogRevision.update({
        where: { id: career.currentRevisionId },
        data: { status: 'superseded' },
      });
    }
    await tx.career.update({
      where: { id: spec.careerId },
      data: {
        currentRevisionId: revisionId,
        summary: `Resumo da revisão ${spec.number}`,
        dayToDay: ['Rotina'],
        totalStages: spec.stages.length,
      },
    });
  });
}
