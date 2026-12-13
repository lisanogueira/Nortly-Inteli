import type {
  DraftCertification,
  DraftMaterial,
  DraftQuestion,
  DraftStage,
  DraftTask,
} from '../interfaces/draft.interface';

export const questionsPerTask = 3;
export const defaultXp = 30;

export function emptyQuestion(): DraftQuestion {
  return {
    prompt: '',
    explanation: '',
    options: [0, 1, 2].map(() => ({ label: '', correct: false })),
  };
}

export function emptyTask(): DraftTask {
  return {
    originId: null,
    title: '',
    topic: '',
    headline: '',
    xp: defaultXp,
    minutes: 10,
    readingMinutes: 5,
    reading: [''],
    mentorId: null,
    questions: Array.from({ length: questionsPerTask }, emptyQuestion),
  };
}

export function emptyMaterial(): DraftMaterial {
  return {
    title: '',
    kind: 'article',
    durationMinutes: 10,
    source: '',
    price: 'free',
    affiliate: false,
    url: '',
    partnerId: null,
  };
}

export function emptyCertification(): DraftCertification {
  return { name: '', issuer: '', price: 'free', url: '' };
}

export function emptyStage(): DraftStage {
  return {
    originId: null,
    title: '',
    description: '',
    tasks: [emptyTask()],
    materials: [],
    certifications: [],
    recommendation: null,
  };
}
