export interface MockProposalDecision {
  id: string;
  decision: string;
  message: string | null;
  actor: { id: string; name: string | null };
  decidedAt: string;
}

export interface MockProposal {
  id: string;
  name: string;
  status: 'review' | 'approved' | 'adjust' | 'refused';
  mentor: { id: string; name: string };
  career: { id: string; name: string };
  submittedAt: string;
  decidedAt: string | null;
  version: number;
  steps: string[];
  previous: { id: string; submittedAt: string; status: string }[];
  decisions: MockProposalDecision[];
  draftId: string | null;
  undo: { decisionId: string; until: string } | null;
}

const day = 86400000;
const ago = (days: number) => new Date(Date.now() - days * day).toISOString();

const rows: [string, string, MockProposal['status'], string, string, string, number, string[]][] = [
  [
    'analista-de-dados',
    'Analista de Dados do zero',
    'review',
    'Marina Duarte',
    'dados',
    'Dados',
    2,
    ['Introdução a dados', 'Planilhas e SQL básico', 'Visualização', 'Projeto final'],
  ],
  [
    'ux-design',
    'UX Design para iniciantes',
    'review',
    'Paulo Reis',
    'ux',
    'Design de Produto',
    1,
    ['Pesquisa com usuários', 'Fluxos e wireframes', 'Protótipo', 'Testes de usabilidade'],
  ],
  [
    'seguranca',
    'Segurança da informação',
    'adjust',
    'Carla Mota',
    'seguranca',
    'Segurança',
    5,
    ['Fundamentos', 'Redes', 'Criptografia'],
  ],
  [
    'back-end-api',
    'Back-end com APIs',
    'approved',
    'Tiago Lima',
    'back-end',
    'Back-end',
    3,
    ['HTTP e REST', 'Banco de dados', 'Autenticação', 'Deploy'],
  ],
  [
    'qa-automacao',
    'QA e automação',
    'refused',
    'Davi Alves',
    'qa',
    'QA',
    4,
    ['Testes manuais', 'Testes automatizados'],
  ],
];

const decisionMessages: Record<string, string> = {
  adjust: 'Faltam exercícios práticos na etapa de redes. Detalhe cada etapa antes de reenviar.',
  refused: 'O conteúdo se sobrepõe a uma trilha oficial já publicada.',
};

export function createProposalsFixture(): MockProposal[] {
  return rows.map(([id, name, status, mentor, careerId, career, daysAgo, steps]) => {
    const decided = status !== 'review';
    const decision = decided
      ? [
          {
            id: `${id}-decision`,
            decision: status,
            message: decisionMessages[status] ?? null,
            actor: { id: 'preview', name: 'Fundador(a)' },
            decidedAt: ago(daysAgo - 1),
          },
        ]
      : [];
    return {
      id,
      name,
      status,
      mentor: { id: `${id}-mentor`, name: mentor },
      career: { id: careerId, name: career },
      submittedAt: ago(daysAgo),
      decidedAt: decided ? ago(daysAgo - 1) : null,
      version: decided ? 2 : 1,
      steps,
      previous:
        id === 'seguranca'
          ? [{ id: 'seguranca-old', submittedAt: ago(30), status: 'refused' }]
          : [],
      decisions: decision,
      draftId: null,
      undo: null,
    };
  });
}
