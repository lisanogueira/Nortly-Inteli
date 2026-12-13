import type {
  CareerOutline,
  DiscoveryQuestionContent,
  QuizQuestion,
  StageCertification,
  StageMaterial,
  StageOutline,
  TaskOutline,
} from '../src/content';
import { initialRevisionId } from '../src/content/domain/initial-revision';

export const testMentor = {
  id: '01testmentorcarla0000000000',
  name: 'Carla Menezes',
  email: 'carla@nortly.dev',
};

export function testQuiz(taskId: string): QuizQuestion[] {
  return [1, 2, 3].map((n) => {
    const questionId = `${taskId}-q${n}`;
    return {
      id: questionId,
      prompt: `Pergunta ${n} de ${taskId}`,
      options: [1, 2, 3].map((o) => ({ id: `${questionId}-o${o}`, label: `Opção ${o}` })),
      correctOptionId: `${questionId}-o2`,
      explanation: `Explicação ${n} de ${taskId}`,
    };
  });
}

export function answersFor(
  taskId: string,
  correct: number,
): { questionId: string; optionId: string }[] {
  return testQuiz(taskId).map((question, index) => ({
    questionId: question.id,
    optionId: index < correct ? question.correctOptionId : `${question.id}-o1`,
  }));
}

function task(
  stageId: string,
  id: string,
  position: number,
  xp: number,
  mentorId: string | null = null,
): TaskOutline {
  return {
    id,
    lineageId: id,
    stageId,
    position,
    title: `Tarefa ${id}`,
    headline: `Headline ${id}`,
    xp,
    minutes: xp / 5,
    mentorId,
  };
}

function stage(careerId: string, id: string, index: number, tasks: TaskOutline[]): StageOutline {
  return {
    id,
    lineageId: id,
    careerId,
    index,
    title: `Etapa ${id}`,
    description: `Descrição ${id}`,
    tasks,
  };
}

export const testCareers: CareerOutline[] = [
  {
    id: 'eixo-prova',
    name: 'Back-end',
    published: true,
    summary: 'Resumo back-end',
    dayToDay: ['APIs', 'Bancos'],
    totalStages: 2,
    revisionId: initialRevisionId('eixo-prova'),
    stages: [
      stage('eixo-prova', 'be-s1', 1, [
        task('be-s1', 'be-t1', 1, 30),
        task('be-s1', 'be-t2', 2, 40, testMentor.id),
      ]),
      stage('eixo-prova', 'be-s2', 2, [
        task('be-s2', 'be-t3', 1, 50),
        task('be-s2', 'be-t4', 2, 60),
      ]),
    ],
  },
  {
    id: 'eixo-perfil',
    name: 'Cloud',
    published: true,
    summary: 'Resumo cloud',
    dayToDay: ['Infra'],
    totalStages: 1,
    revisionId: initialRevisionId('eixo-perfil'),
    stages: [stage('eixo-perfil', 'cl-s1', 1, [task('cl-s1', 'cl-t1', 1, 30)])],
  },
  {
    id: 'simulado-adaptativo',
    name: 'Front-end',
    published: false,
    summary: 'Resumo front-end',
    dayToDay: ['Interfaces'],
    totalStages: 6,
    revisionId: null,
    stages: [],
  },
];

export const testMaterial: StageMaterial = {
  id: 'be-s1-m1',
  title: 'Material be-s1',
  kind: 'video',
  durationMinutes: 20,
  source: 'Nortly',
  price: 'free',
  affiliate: false,
  url: 'https://example.com/material',
};

export const testCertification: StageCertification = {
  id: 'be-s1-c1',
  name: 'Certificação be-s1',
  issuer: 'Nortly',
  price: 'paid',
  url: 'https://example.com/certification',
};

export const testRecommendation = {
  id: 'be-s1-r1',
  stageId: 'be-s1',
  materialTitle: 'Material be-s1',
  quote: 'Recomendo muito.',
};

export const testDiscovery: DiscoveryQuestionContent[] = [
  {
    id: 'd1',
    prompt: 'Pergunta d1',
    options: [
      { id: 'd1-a', label: 'Opção d1-a', weights: { 'eixo-prova': 2, 'eixo-perfil': 1 } },
      { id: 'd1-b', label: 'Opção d1-b', weights: { 'simulado-adaptativo': 2 } },
    ],
  },
  {
    id: 'd2',
    prompt: 'Pergunta d2',
    options: [
      { id: 'd2-a', label: 'Opção d2-a', weights: { 'eixo-perfil': 2 } },
      { id: 'd2-b', label: 'Opção d2-b', weights: { 'eixo-prova': 2 } },
    ],
  },
];

export const testInterviewQuestions: { id: string; careerId: string; prompt: string }[] = [
  ...[1, 2, 3, 4, 5].map((n) => ({
    id: `be-iq${n}`,
    careerId: 'eixo-prova',
    prompt: `Pergunta de entrevista ${n} de back-end`,
  })),
  ...[1, 2].map((n) => ({
    id: `cl-iq${n}`,
    careerId: 'eixo-perfil',
    prompt: `Pergunta de entrevista ${n} de cloud`,
  })),
];
