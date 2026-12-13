import type {
  CareerOutline,
  ContentRepository,
  DiscoveryQuestionContent,
  StageResources,
  TaskContent,
} from '../../src/content';
import {
  testCareers,
  testCertification,
  testDiscovery,
  testMaterial,
  testMentor,
  testQuiz,
  testRecommendation,
} from '../catalog-data';

export class FakeContentRepository implements ContentRepository {
  constructor(private readonly careers: CareerOutline[] = testCareers) {}

  listCareers(): Promise<CareerOutline[]> {
    return Promise.resolve(this.careers);
  }

  findCareer(_tx: unknown, careerId: string): Promise<CareerOutline | null> {
    return Promise.resolve(this.careers.find((career) => career.id === careerId) ?? null);
  }

  findTask(_tx: unknown, taskId: string): Promise<TaskContent | null> {
    for (const career of this.careers) {
      for (const stage of career.stages) {
        const outline = stage.tasks.find((task) => task.id === taskId);
        if (outline) {
          return Promise.resolve({
            ...outline,
            careerId: career.id,
            topic: `Tópico ${outline.id}`,
            readingMinutes: 3,
            reading: [`Leitura ${outline.id}`],
            mentorName: outline.mentorId ? testMentor.name : null,
            questions: testQuiz(outline.id),
          });
        }
      }
    }
    return Promise.resolve(null);
  }

  findStageResources(_tx: unknown, stageId: string): Promise<StageResources> {
    if (stageId !== testRecommendation.stageId) {
      return Promise.resolve({ materials: [], certifications: [], recommendation: null });
    }
    return Promise.resolve({
      materials: [testMaterial],
      certifications: [testCertification],
      recommendation: {
        id: testRecommendation.id,
        mentorId: testMentor.id,
        mentorName: testMentor.name,
        materialTitle: testRecommendation.materialTitle,
        quote: testRecommendation.quote,
      },
    });
  }

  listDiscoveryQuestions(): Promise<DiscoveryQuestionContent[]> {
    return Promise.resolve(testDiscovery);
  }
}
