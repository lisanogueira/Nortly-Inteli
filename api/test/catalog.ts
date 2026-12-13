import { initialRevisionId, initialRevisionNumber } from '../src/content/domain/initial-revision';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';
import {
  testCareers,
  testCertification,
  testDiscovery,
  testInterviewQuestions,
  testMaterial,
  testMentor,
  testQuiz,
  testRecommendation,
} from './catalog-data';

export async function seedTestCatalogWith(database: DatabaseService): Promise<void> {
  await database.transaction(async (tx) => {
    await tx.user.create({
      data: { ...testMentor, provider: 'email', onboardingCompletedAt: null },
    });
    for (const [careerIndex, career] of testCareers.entries()) {
      await tx.career.create({
        data: {
          id: career.id,
          name: career.name,
          published: career.published,
          summary: career.summary,
          dayToDay: career.dayToDay,
          totalStages: career.totalStages,
          position: careerIndex + 1,
        },
      });
      const revisionId = initialRevisionId(career.id);
      if (career.stages.length > 0) {
        await tx.catalogRevision.create({
          data: {
            id: revisionId,
            careerId: career.id,
            number: initialRevisionNumber,
            summary: career.summary,
            dayToDay: career.dayToDay,
            totalStages: career.totalStages,
            status: 'published',
            publishedAt: new Date(),
          },
        });
        await tx.career.update({
          where: { id: career.id },
          data: { currentRevisionId: revisionId },
        });
      }
      for (const stage of career.stages) {
        await tx.stage.create({
          data: {
            id: stage.id,
            lineageId: stage.lineageId,
            careerId: career.id,
            revisionId,
            index: stage.index,
            title: stage.title,
            description: stage.description,
          },
        });
        for (const outline of stage.tasks) {
          await tx.task.create({
            data: {
              id: outline.id,
              lineageId: outline.lineageId,
              stageId: stage.id,
              position: outline.position,
              title: outline.title,
              topic: `Tópico ${outline.id}`,
              headline: outline.headline,
              xp: outline.xp,
              minutes: outline.minutes,
              readingMinutes: 3,
              reading: [`Leitura ${outline.id}`],
              mentorId: outline.mentorId,
            },
          });
          for (const [questionIndex, question] of testQuiz(outline.id).entries()) {
            await tx.question.create({
              data: {
                id: question.id,
                taskId: outline.id,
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
    }
    for (const question of testInterviewQuestions) {
      const position = Number(question.id.slice(-1));
      await tx.interviewQuestion.create({ data: { ...question, position } });
    }
    await tx.material.create({ data: { ...testMaterial, stageId: 'be-s1', position: 1 } });
    await tx.certification.create({
      data: { ...testCertification, stageId: 'be-s1', position: 1 },
    });
    await tx.stageRecommendation.create({
      data: { ...testRecommendation, mentorId: testMentor.id },
    });
    for (const [questionIndex, question] of testDiscovery.entries()) {
      await tx.discoveryQuestion.create({
        data: {
          id: question.id,
          position: questionIndex + 1,
          prompt: question.prompt,
          options: {
            create: question.options.map((option, optionIndex) => ({
              id: option.id,
              position: optionIndex + 1,
              label: option.label,
              weights: option.weights,
            })),
          },
        },
      });
    }
  });
}

export function seedTestCatalog(testApp: TestApp): Promise<void> {
  return seedTestCatalogWith(testApp.app.get(DatabaseService));
}
