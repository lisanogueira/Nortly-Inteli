import type {
  CareerDraftDocument,
  DraftCertification,
  DraftMaterial,
  DraftRecommendation,
} from './career-document';

export interface PreviewQuestion {
  number: number;
  prompt: string;
  options: { label: string }[];
  explanation: string;
}

export interface PreviewTask {
  number: number;
  title: string;
  topic: string;
  headline: string;
  xp: number;
  minutes: number;
  readingMinutes: number;
  reading: string[];
  mentorId: string | null;
  questions: PreviewQuestion[];
}

export interface PreviewStage {
  number: number;
  title: string;
  description: string;
  tasks: PreviewTask[];
  materials: DraftMaterial[];
  certifications: DraftCertification[];
  recommendation: DraftRecommendation | null;
}

export interface CareerPreview {
  summary: string;
  dayToDay: string[];
  stages: PreviewStage[];
}

export function draftPreview(document: CareerDraftDocument): CareerPreview {
  return {
    summary: document.summary,
    dayToDay: [...document.dayToDay],
    stages: document.stages.map((stage, stageIndex) => ({
      number: stageIndex + 1,
      title: stage.title,
      description: stage.description,
      tasks: stage.tasks.map((task, taskIndex) => ({
        number: taskIndex + 1,
        title: task.title,
        topic: task.topic,
        headline: task.headline,
        xp: task.xp,
        minutes: task.minutes,
        readingMinutes: task.readingMinutes,
        reading: [...task.reading],
        mentorId: task.mentorId,
        questions: task.questions.map((question, questionIndex) => ({
          number: questionIndex + 1,
          prompt: question.prompt,
          options: question.options.map((option) => ({ label: option.label })),
          explanation: question.explanation,
        })),
      })),
      materials: stage.materials.map((material) => ({ ...material })),
      certifications: stage.certifications.map((certification) => ({ ...certification })),
      recommendation: stage.recommendation && { ...stage.recommendation },
    })),
  };
}
