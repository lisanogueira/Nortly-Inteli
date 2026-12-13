import type { CareerDraftDocument, DraftStage } from '../src/content/domain/career-document';
import type { RevisionSource } from '../src/content/domain/revision-to-draft';
import { seedCareers } from '../src/database/seed-careers';
import { resourcesOf, tasksOf } from '../src/database/seed-content';

export function seedCareerDocument(careerId: string, mentorId = 'mentor-1'): CareerDraftDocument {
  const career = seedCareers.find((candidate) => candidate.id === careerId);
  if (!career) throw new Error(`seed without ${careerId}`);
  const stages = career.stages.map((stage, offset): DraftStage => {
    const index = offset + 1;
    const resources = resourcesOf(stage, index);
    return {
      originId: stage.id,
      title: stage.title,
      description: stage.description,
      tasks: tasksOf(stage, index).map((task) => ({
        originId: task.id,
        title: task.title,
        topic: task.topic,
        headline: task.headline,
        xp: task.xp,
        minutes: task.minutes,
        readingMinutes: task.readingMinutes,
        reading: task.reading,
        mentorId: task.mentored ? mentorId : null,
        questions: task.questions.map((question) => ({
          prompt: question.prompt,
          explanation: question.explanation,
          options: question.labels.map((label, optionIndex) => ({
            label,
            correct: optionIndex === question.correctIndex,
          })),
        })),
      })),
      materials: resources.materials.map((material) => ({
        title: material.title,
        kind: material.kind,
        durationMinutes: material.durationMinutes,
        source: material.source,
        price: material.price,
        affiliate: material.affiliate,
        url: material.url,
        partnerId: null,
      })),
      certifications: resources.certifications.map((certification) => ({
        name: certification.name,
        issuer: certification.issuer,
        price: certification.price,
        url: certification.url,
      })),
      recommendation: { mentorId, ...resources.recommendation },
    };
  });
  return { summary: career.summary, dayToDay: career.dayToDay, stages };
}

export function seedRevisionSource(careerId: string, mentorId = 'mentor-1'): RevisionSource {
  const career = seedCareers.find((candidate) => candidate.id === careerId);
  if (!career) throw new Error(`seed without ${careerId}`);
  return {
    summary: career.summary,
    dayToDay: career.dayToDay,
    stages: career.stages.map((stage, offset) => {
      const index = offset + 1;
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
          mentorId: task.mentored ? mentorId : null,
          questions: task.questions.map((question) => ({
            id: question.id,
            prompt: question.prompt,
            explanation: question.explanation,
            correctOptionId: `${question.id}-o${question.correctIndex + 1}`,
            options: question.labels.map((label, optionIndex) => ({
              id: `${question.id}-o${optionIndex + 1}`,
              label,
            })),
          })),
        })),
        materials: resources.materials.map((material) => ({
          title: material.title,
          kind: material.kind,
          durationMinutes: material.durationMinutes,
          source: material.source,
          price: material.price,
          affiliate: material.affiliate,
          url: material.url,
          partnerId: null,
        })),
        certifications: resources.certifications.map((certification) => ({
          name: certification.name,
          issuer: certification.issuer,
          price: certification.price,
          url: certification.url,
        })),
        recommendation: { mentorId, ...resources.recommendation },
      };
    }),
  };
}
