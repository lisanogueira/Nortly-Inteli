import type { CareerDraftDocument, DraftStage } from './career-document';

export interface RevisionSourceQuestion {
  id: string;
  prompt: string;
  explanation: string;
  correctOptionId: string;
  options: { id: string; label: string }[];
}

export interface RevisionSourceTask {
  id: string;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
  questions: RevisionSourceQuestion[];
}

export interface RevisionSourceStage {
  id: string;
  title: string;
  description: string;
  tasks: RevisionSourceTask[];
  materials: {
    title: string;
    kind: 'video' | 'course' | 'article';
    durationMinutes: number;
    source: string;
    price: 'free' | 'paid';
    affiliate: boolean;
    url: string;
    partnerId: string | null;
  }[];
  certifications: { name: string; issuer: string; price: 'free' | 'paid'; url: string }[];
  recommendation: { mentorId: string; materialTitle: string; quote: string } | null;
}

export interface RevisionSource {
  summary: string;
  dayToDay: string[];
  stages: RevisionSourceStage[];
}

function stageDocument(stage: RevisionSourceStage): DraftStage {
  return {
    originId: stage.id,
    title: stage.title,
    description: stage.description,
    tasks: stage.tasks.map((task) => ({
      originId: task.id,
      title: task.title,
      topic: task.topic,
      headline: task.headline,
      xp: task.xp,
      minutes: task.minutes,
      readingMinutes: task.readingMinutes,
      reading: [...task.reading],
      mentorId: task.mentorId,
      questions: task.questions.map((question) => ({
        prompt: question.prompt,
        explanation: question.explanation,
        options: question.options.map((option) => ({
          label: option.label,
          correct: option.id === question.correctOptionId,
        })),
      })),
    })),
    materials: stage.materials.map((material) => ({ ...material })),
    certifications: stage.certifications.map((certification) => ({ ...certification })),
    recommendation: stage.recommendation && { ...stage.recommendation },
  };
}

export function revisionToDraft(source: RevisionSource): CareerDraftDocument {
  return {
    summary: source.summary,
    dayToDay: [...source.dayToDay],
    stages: source.stages.map(stageDocument),
  };
}
