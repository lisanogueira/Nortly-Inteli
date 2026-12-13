import type { UserDetailDto } from '../../features/users/schemas/user.schema';

export type MockUser = Omit<UserDetailDto, 'cases'>;

const day = 86_400_000;

function ago(days: number) {
  return new Date(Date.now() - days * day).toISOString();
}

const people: [string, string, string, 'free' | 'paid', string | null, boolean][] = [
  ['ana', 'Ana Ribeiro', 'ana@exemplo.com', 'free', 'Front-end', true],
  ['bruno', 'Bruno Castro', 'bruno@exemplo.com', 'paid', 'Dados', true],
  ['camila', 'Camila Dias', 'camila@exemplo.com', 'paid', 'Back-end', true],
  ['leo', 'Léo T.', 'leo.t@exemplo.com', 'free', null, false],
  ['pedro', 'Pedro Gomes', 'pedro@exemplo.com', 'free', 'UX', true],
  ['igor', 'Igor P.', 'igor@exemplo.com', 'free', null, true],
  ['nina', 'Nina F.', 'nina@exemplo.com', 'free', null, true],
  ['caio', 'Caio B.', 'caio@exemplo.com', 'free', null, true],
  ['vagas-sul', 'Parceria Vagas Sul', 'vagas-sul@exemplo.com', 'free', null, true],
];

export function createUsersFixture(): MockUser[] {
  return people.map(([id, name, email, plan, career, onboardingCompleted], index) => ({
    id,
    name,
    email,
    plan,
    status: id === 'pedro' ? 'suspended' : 'open',
    createdAt: ago(200 - index * 11),
    version: 1,
    career: career ? { id: career.toLowerCase(), name: career } : null,
    onboardingCompleted,
    sanctions:
      id === 'pedro'
        ? [
            {
              id: 'sanction-pedro-1',
              kind: 'suspension',
              reason: 'Publicações repetidas depois de aviso.',
              startsAt: ago(2),
              endsAt: new Date(Date.now() + 5 * day).toISOString(),
              liftedAt: null,
            },
          ]
        : [],
    purgeAt: null,
  }));
}
