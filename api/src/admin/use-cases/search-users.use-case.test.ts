import { adminUsersKit } from '../../../test/admin-users-setup';
import { SearchUsersUseCase } from './search-users.use-case';

function setup() {
  const kit = adminUsersKit();
  const useCase = new SearchUsersUseCase(kit.database, kit.clock, kit.directory, kit.plans);
  return { ...kit, useCase };
}

const base = { limit: 20 };

it('finds by the prefix of the email or of the name', async () => {
  const { directoryRows, useCase } = setup();
  directoryRows.add({ id: 'u1', name: 'Ana Souza', email: 'ana@nortly.dev' });
  directoryRows.add({ id: 'u2', name: 'Beatriz', email: 'bia@nortly.dev' });
  const byEmail = await useCase.execute({ ...base, q: 'bia' });
  expect(byEmail.items.map((item) => item.id)).toEqual(['u2']);
  const byName = await useCase.execute({ ...base, q: 'ANA S' });
  expect(byName.items.map((item) => item.id)).toEqual(['u1']);
});

it('computes the status from the sanctions at the clock time', async () => {
  const { directoryRows, useCase, clock } = setup();
  const now = clock.now();
  const sanction = {
    id: 's1',
    userId: 'u1',
    kind: 'suspension' as const,
    reason: 'Motivo',
    caseId: null,
    startsAt: new Date(now.getTime() - 3_600_000),
    endsAt: new Date(now.getTime() + 3_600_000),
    createdBy: 'staff',
    liftedAt: null,
    liftedBy: null,
  };
  directoryRows.add({ id: 'u1', sanctions: [sanction] });
  directoryRows.add({ id: 'u2', closedAt: now });
  directoryRows.add({
    id: 'u3',
    sanctions: [{ ...sanction, id: 's2', kind: 'ban', endsAt: null }],
  });
  directoryRows.add({ id: 'u4' });
  const page = await useCase.execute(base);
  const statusOf = (id: string) => page.items.find((item) => item.id === id)?.status;
  expect(statusOf('u1')).toBe('suspended');
  expect(statusOf('u2')).toBe('closed');
  expect(statusOf('u3')).toBe('banned');
  expect(statusOf('u4')).toBe('open');
  const banned = await useCase.execute({ ...base, status: 'banned' });
  expect(banned.items.map((item) => item.id)).toEqual(['u3']);
});

it('answers only the operational identity, the plan and the version', async () => {
  const { directoryRows, useCase, plans } = setup();
  directoryRows.add({ id: 'u1', adminVersion: 4 });
  plans.tier = 'paid';
  const page = await useCase.execute(base);
  expect(page.items[0]).toEqual({
    id: 'u1',
    name: 'u1',
    email: 'u1@nortly.dev',
    plan: 'paid',
    status: 'open',
    createdAt: '2026-10-01T12:00:00.000Z',
    version: 4,
  });
});

it('pages with a cursor tied to the query', async () => {
  const { directoryRows, useCase } = setup();
  for (const [index, id] of ['a', 'b', 'c'].entries()) {
    directoryRows.add({ id, createdAt: new Date(`2026-10-0${index + 1}T12:00:00Z`) });
  }
  const first = await useCase.execute({ ...base, limit: 2 });
  expect(first.items.map((item) => item.id)).toEqual(['c', 'b']);
  const second = await useCase.execute({ ...base, limit: 2, cursor: first.nextCursor ?? '' });
  expect(second.items.map((item) => item.id)).toEqual(['a']);
  expect(second.nextCursor).toBeNull();
  await expect(
    useCase.execute({ ...base, q: 'abc', cursor: first.nextCursor ?? '' }),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_query' });
});
