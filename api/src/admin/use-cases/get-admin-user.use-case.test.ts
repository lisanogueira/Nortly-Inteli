import { adminUsersKit } from '../../../test/admin-users-setup';
import { reportOf } from '../../../test/moderation-setup';
import { GetAdminUserUseCase } from './get-admin-user.use-case';

function setup() {
  const kit = adminUsersKit();
  return { ...kit, useCase: new GetAdminUserUseCase(kit.database, kit.clock, kit.userDetails) };
}

it('answers exactly the contract keys for an open account', async () => {
  const { directoryRows, useCase } = setup();
  directoryRows.add({
    id: 'u1',
    name: 'Ana',
    email: 'ana@nortly.dev',
    adminVersion: 3,
    career: { id: 'eixo-prova', name: 'Back-end' },
  });
  const detail = await useCase.execute('u1');
  expect(Object.keys(detail).sort()).toEqual([
    'career',
    'cases',
    'createdAt',
    'email',
    'id',
    'name',
    'onboardingCompleted',
    'plan',
    'purgeAt',
    'sanctions',
    'status',
    'version',
  ]);
  expect(detail).toMatchObject({
    id: 'u1',
    status: 'open',
    plan: 'free',
    version: 3,
    career: { id: 'eixo-prova', name: 'Back-end' },
    onboardingCompleted: true,
    sanctions: [],
    cases: [],
    purgeAt: null,
  });
});

it('lists the sanctions with their dates and the cases about the account', async () => {
  const { directoryRows, useCase, cases, clock } = setup();
  directoryRows.add({
    id: 'u1',
    sanctions: [
      {
        id: 's1',
        userId: 'u1',
        kind: 'suspension',
        reason: 'Conteúdo ofensivo',
        caseId: 'c1',
        startsAt: new Date('2026-10-01T10:00:00Z'),
        endsAt: new Date('2026-10-08T10:00:00Z'),
        createdBy: 'staff',
        liftedAt: new Date('2026-10-02T10:00:00Z'),
        liftedBy: 'staff',
      },
    ],
  });
  await cases.database.transaction((tx) =>
    cases.moderation.open(tx, reportOf({ authorId: 'u1' }), clock.now()),
  );
  const detail = await useCase.execute('u1');
  expect(detail.sanctions).toEqual([
    {
      id: 's1',
      kind: 'suspension',
      reason: 'Conteúdo ofensivo',
      startsAt: '2026-10-01T10:00:00.000Z',
      endsAt: '2026-10-08T10:00:00.000Z',
      liftedAt: '2026-10-02T10:00:00.000Z',
    },
  ]);
  expect(detail.cases).toEqual([expect.objectContaining({ targetType: 'post', resolution: null })]);
});

it('shows the purge date thirty days after the closing', async () => {
  const { directoryRows, useCase } = setup();
  directoryRows.add({ id: 'u1', closedAt: new Date('2026-10-20T12:00:00Z') });
  const detail = await useCase.execute('u1');
  expect(detail).toMatchObject({ status: 'closed', purgeAt: '2026-11-19T12:00:00.000Z' });
});

it('answers 404 user_not_found', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('ghost')).rejects.toMatchObject({
    status: 404,
    code: 'user_not_found',
  });
});
