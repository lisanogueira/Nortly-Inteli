import type { DraftDocument } from '@admin/features/trails';

export interface MockRevision {
  id: string;
  careerId: string;
  number: number;
  status: 'published' | 'superseded';
  publishedAt: string;
  publishedBy: { id: string; name: string } | null;
  enrolled: number;
  content: DraftDocument;
}

export interface MockCareer {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevisionId: string | null;
}

export interface MockDraft {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: DraftDocument;
  version: number;
  updatedAt: string;
  updatedBy: { id: string; name: string };
  open: boolean;
}

const day = 86400000;
const author = { id: 'preview', name: 'Fundador(a)' };
const ago = (days: number) => new Date(Date.now() - days * day).toISOString();

export function emptyDocument(): DraftDocument {
  return { summary: '', dayToDay: [], stages: [] };
}

function question(topic: string, index: number) {
  return {
    prompt: `Qual afirmação sobre ${topic} está correta? (${index + 1})`,
    explanation: `A alternativa correta resume o conceito central de ${topic}.`,
    options: [
      { label: 'Descreve o conceito com precisão', correct: true },
      { label: 'Confunde o conceito com outro', correct: false },
      { label: 'Não tem relação com o tema', correct: false },
    ],
  };
}

export function documentFrom(summary: string, titles: string[]): DraftDocument {
  return {
    summary,
    dayToDay: ['Conversar com o time', 'Revisar e entregar o trabalho do dia'],
    stages: titles.map((title, stageIndex) => ({
      originId: `stage-${stageIndex + 1}`,
      title,
      description: `Tudo o que você precisa para dominar ${title.toLowerCase()}.`,
      tasks: [30, 40].map((xp, taskIndex) => ({
        originId: `task-${stageIndex + 1}-${taskIndex + 1}`,
        title: `${title}: tarefa ${taskIndex + 1}`,
        topic: title,
        headline: `Entenda ${title.toLowerCase()} na prática`,
        xp,
        minutes: 10,
        readingMinutes: 5,
        reading: [
          `Leitura guiada sobre ${title.toLowerCase()}.`,
          'Exemplo comentado passo a passo.',
        ],
        mentorId: null,
        questions: [0, 1, 2].map((index) => question(title, index)),
      })),
      materials: [
        {
          title: `Introdução a ${title}`,
          kind: 'article',
          durationMinutes: 15,
          source: 'Nortly',
          price: 'free',
          affiliate: false,
          url: 'https://nortly.example/material',
          partnerId: null,
        },
      ],
      certifications: [],
      recommendation: null,
    })),
  };
}

const frontTitles = ['Fundamentos da web', 'JavaScript essencial', 'React na prática'];

export function createCatalogFixture() {
  const careers: MockCareer[] = [
    {
      id: 'front-end',
      name: 'Front-end',
      published: true,
      position: 1,
      currentRevisionId: 'front-end-2',
    },
    { id: 'dados', name: 'Dados', published: true, position: 2, currentRevisionId: 'dados-1' },
    {
      id: 'back-end',
      name: 'Back-end',
      published: true,
      position: 3,
      currentRevisionId: 'back-end-1',
    },
    {
      id: 'ux',
      name: 'Design de Produto',
      published: false,
      position: 4,
      currentRevisionId: 'ux-1',
    },
    { id: 'seguranca', name: 'Segurança', published: false, position: 5, currentRevisionId: null },
    { id: 'qa', name: 'QA', published: false, position: 6, currentRevisionId: null },
  ];
  const revision = (
    careerId: string,
    number: number,
    status: MockRevision['status'],
    enrolled: number,
    titles: string[],
    daysAgo: number,
  ): MockRevision => ({
    id: `${careerId}-${number}`,
    careerId,
    number,
    status,
    publishedAt: ago(daysAgo),
    publishedBy: author,
    enrolled,
    content: documentFrom(`Trilha de ${careerId}, revisão ${number}.`, titles),
  });
  const revisions: MockRevision[] = [
    revision('front-end', 1, 'superseded', 1520, frontTitles.slice(0, 2), 60),
    revision('front-end', 2, 'published', 320, frontTitles, 14),
    revision(
      'dados',
      1,
      'published',
      1120,
      ['Introdução a dados', 'SQL básico', 'Visualização'],
      45,
    ),
    revision(
      'back-end',
      1,
      'published',
      960,
      ['HTTP e REST', 'Banco de dados', 'Autenticação'],
      45,
    ),
    revision('ux', 1, 'published', 0, ['Pesquisa', 'Fluxos', 'Protótipo'], 30),
  ];
  const frontDraft = documentFrom('Trilha de front-end, edição em andamento.', [
    ...frontTitles,
    'Testes',
  ]);
  const incompleteStage = frontDraft.stages[3];
  if (incompleteStage) incompleteStage.description = '';
  const drafts: MockDraft[] = [
    {
      id: 'front-end-draft',
      careerId: 'front-end',
      basedOnRevisionId: 'front-end-2',
      sourceMentorTrailId: null,
      content: frontDraft,
      version: 3,
      updatedAt: ago(1),
      updatedBy: author,
      open: true,
    },
    {
      id: 'qa-draft',
      careerId: 'qa',
      basedOnRevisionId: null,
      sourceMentorTrailId: null,
      content: emptyDocument(),
      version: 1,
      updatedAt: ago(2),
      updatedBy: author,
      open: true,
    },
  ];
  return { careers, revisions, drafts };
}
