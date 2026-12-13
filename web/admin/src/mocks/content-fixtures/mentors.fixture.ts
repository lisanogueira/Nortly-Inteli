export interface MockMentorDecision {
  id: string;
  decision: 'verified' | 'refused' | 'undo';
  reason: string | null;
  checklist: {
    linkedinMatches: boolean;
    roleConfirmed: boolean;
    motivationAdequate: boolean;
  } | null;
  actor: { id: string; name: string | null };
  decidedAt: string;
}
export interface MockMentor {
  userId: string;
  name: string;
  email: string;
  jobTitle: string;
  status: 'pending' | 'verified' | 'refused';
  submittedAt: string;
  dueAt: string | null;
  decidedAt: string | null;
  version: number;
  linkedinUrl: string;
  reason: string;
  applications: { id: string; submittedAt: string; status: string; decidedAt: string | null }[];
  decisions: MockMentorDecision[];
  undo: { decisionId: string; until: string } | null;
  retryAvailableAt: string | null;
}
const day = 86400000;
const people = [
  [
    'marina',
    'Marina Duarte',
    'Analista de Dados',
    'Loja Azul',
    'pending',
    '4 dias úteis',
    'vence amanhã',
  ],
  [
    'paulo',
    'Paulo Reis',
    'Engenheiro de Software',
    'Oficina Dev',
    'pending',
    '3 dias úteis',
    '2 dias úteis',
  ],
  [
    'helena',
    'Helena Souza',
    'Designer de Produto',
    'Casa Verde',
    'pending',
    '3 dias úteis',
    '2 dias úteis',
  ],
  ['tiago', 'Tiago Lima', 'Tech Lead', 'Rede Norte', 'pending', '1 dia útil', '4 dias úteis'],
  [
    'carla',
    'Carla Mota',
    'Analista de Segurança',
    'Banco Sul',
    'pending',
    '1 dia útil',
    '4 dias úteis',
  ],
  ['davi', 'Davi Alves', 'QA', 'Fábrica de Apps', 'pending', 'hoje', '5 dias úteis'],
  [
    'rafaela',
    'Rafaela Costa',
    'Engenheira de Dados',
    'Rio Bytes',
    'verified',
    '12 dias úteis',
    'selo desde 03/10',
  ],
  [
    'bruno',
    'Bruno Matos',
    'Dev Back-end',
    'Loja Azul',
    'verified',
    '20 dias úteis',
    'selo desde 25/09',
  ],
  [
    'livia',
    'Lívia Prado',
    'Product Manager',
    'Casa Verde',
    'verified',
    '25 dias úteis',
    'selo desde 19/09',
  ],
  [
    'otavio',
    'Otávio Nunes',
    'Dev Sênior',
    'Startup X',
    'refused',
    '10 dias úteis',
    'novo pedido em 4 dias',
  ],
  [
    'sofia',
    'Sofia Lins',
    'Arquiteta de Soluções',
    'Oficina Dev',
    'refused',
    '18 dias úteis',
    'pode tentar novamente',
  ],
] as const;
export function createMentorsFixture(): MockMentor[] {
  return people.map(([id, name, role, company, status], index) => {
    const submittedAt = new Date(Date.now() - (index + 1) * day).toISOString();
    const decidedAt =
      status === 'pending' ? null : new Date(Date.now() - index * day).toISOString();
    return {
      userId: id,
      name,
      email: `${id}@exemplo.com`,
      jobTitle: `${role} na ${company}`,
      status,
      submittedAt,
      dueAt: status === 'pending' ? new Date(Date.now() + (5 - index) * day).toISOString() : null,
      decidedAt,
      version: 1,
      linkedinUrl: `https://www.linkedin.com/in/${id}`,
      reason: 'Quero ajudar quem está migrando de áreas administrativas para dados, como eu fiz.',
      applications: [{ id: `app-${id}`, submittedAt, status, decidedAt }],
      decisions:
        status === 'pending' || !decidedAt
          ? []
          : [
              {
                id: `dec-${id}`,
                decision: status,
                reason: status === 'refused' ? 'O cargo não confere com o LinkedIn público' : null,
                checklist: null,
                actor: { id: 'founder', name: 'Fundador(a)' },
                decidedAt,
              },
            ],
      undo: null,
      retryAvailableAt:
        status === 'refused' && decidedAt
          ? new Date(Date.parse(decidedAt) + 7 * day).toISOString()
          : null,
    };
  });
}
