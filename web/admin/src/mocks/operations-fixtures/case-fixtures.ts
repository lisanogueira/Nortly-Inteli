import type { CaseDetailDto } from '../../features/moderation/schemas/case.schema';

export interface MockCase extends Omit<CaseDetailDto, 'allowedActions'> {
  authorId: string | null;
  snapshot: {
    target: CaseDetailDto['target'];
    authorVersion: number;
  } | null;
}

const hour = 3_600_000;

function dueIn(hours: number) {
  return new Date(Date.now() + hours * hour).toISOString();
}

function ago(hours: number) {
  return new Date(Date.now() - hours * hour).toISOString();
}

const noReasons = { spam: 0, offensive: 0, misinformation: 0, inappropriate: 0, other: 0 };

export function createCasesFixture(): MockCase[] {
  return [
    {
      id: 'report-1',
      authorId: 'leo',
      targetType: 'post',
      status: 'open',
      resolution: null,
      reportCount: 2,
      topReason: 'spam',
      openedAt: ago(37),
      dueAt: dueIn(11),
      version: 1,
      reasons: { ...noReasons, spam: 2 },
      target: {
        available: true,
        excerpt:
          'Quer entrar em tech em 30 dias? Meu curso garante vaga. Chama no direto que eu passo o desconto, só hoje!',
        createdAt: ago(40),
        author: { id: 'leo', name: 'Léo T.' },
        context: 'Comunidade · sala Front-end iniciante',
      },
      authorHistory: { previousCases: 1, activeSanction: null },
      decisions: [],
      undo: null,
      snapshot: null,
    },
    {
      id: 'report-2',
      authorId: 'vagas-sul',
      targetType: 'recommendation',
      status: 'open',
      resolution: null,
      reportCount: 1,
      topReason: 'other',
      openedAt: ago(29),
      dueAt: dueIn(19),
      version: 1,
      reasons: { ...noReasons, other: 1 },
      target: {
        available: true,
        excerpt: 'Recomendação pública com endereço indisponível.',
        createdAt: ago(120),
        author: { id: 'vagas-sul', name: 'Parceria Vagas Sul' },
        context: 'Etapa 3 · Fundamentos de dados',
      },
      authorHistory: { previousCases: 0, activeSanction: null },
      decisions: [],
      undo: null,
      snapshot: null,
    },
    {
      id: 'report-3',
      authorId: 'igor',
      targetType: 'reply',
      status: 'open',
      resolution: null,
      reportCount: 3,
      topReason: 'offensive',
      openedAt: ago(51),
      dueAt: ago(3),
      version: 1,
      reasons: { ...noReasons, offensive: 2, inappropriate: 1 },
      target: {
        available: true,
        excerpt: 'Mensagem pública sinalizada por ofensa à pessoa participante da sala.',
        createdAt: ago(55),
        author: { id: 'igor', name: 'Igor P.' },
        context: 'Comunidade · sala Carreira em dados',
      },
      authorHistory: { previousCases: 1, activeSanction: null },
      decisions: [],
      undo: null,
      snapshot: null,
    },
    {
      id: 'report-4',
      authorId: 'nina',
      targetType: 'post',
      status: 'open',
      resolution: null,
      reportCount: 1,
      topReason: 'misinformation',
      openedAt: ago(7),
      dueAt: dueIn(41),
      version: 1,
      reasons: { ...noReasons, misinformation: 1 },
      target: {
        available: true,
        excerpt: 'Dica pública sobre remuneração, sem fonte de referência.',
        createdAt: ago(9),
        author: { id: 'nina', name: 'Nina F.' },
        context: 'Comunidade · sala Primeiro emprego',
      },
      authorHistory: { previousCases: 0, activeSanction: null },
      decisions: [],
      undo: null,
      snapshot: null,
    },
    {
      id: 'report-5',
      authorId: 'caio',
      targetType: 'post',
      status: 'resolved',
      resolution: 'removed',
      reportCount: 2,
      topReason: 'spam',
      openedAt: ago(80),
      dueAt: ago(32),
      version: 2,
      reasons: { ...noReasons, spam: 2 },
      target: { available: false, excerpt: null, createdAt: null, author: null, context: null },
      authorHistory: { previousCases: 0, activeSanction: null },
      decisions: [
        {
          id: 'decision-report-5',
          action: 'remove',
          reason: 'Mensagem promocional repetida em várias salas.',
          actor: { id: 'preview-founder', name: 'Equipe de demonstração' },
          decidedAt: ago(30),
        },
      ],
      undo: null,
      snapshot: null,
    },
  ];
}

export function allowedActionsOf(item: MockCase): CaseDetailDto['allowedActions'] {
  if (item.status !== 'open') return [];
  return item.targetType === 'recommendation'
    ? ['ignore', 'remove']
    : ['ignore', 'remove', 'suspend'];
}
