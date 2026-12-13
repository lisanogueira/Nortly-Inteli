import { FakeUserRepository } from '../../../test/fakes/user-repository';
import { FakeWeeklyXpRepository } from '../../../test/fakes/weekly-xp-repository';
import { trailKit } from '../../../test/trail-setup';
import { RankingBoard } from '../ranking-board';
import { GetWeeklyRankingUseCase } from './get-weekly-ranking.use-case';

function setup(enroll = true) {
  const kit = trailKit();
  const users = new FakeUserRepository([
    {
      id: 'u1',
      name: 'Ana',
      email: 'ana@nortly.dev',
      phone: null,
      passwordHash: null,
      provider: 'email',
      role: 'user',
      onboardingCompletedAt: null,
    },
  ]);
  const repository = new FakeWeeklyXpRepository([
    { userId: 'u2', nickname: 'Bia', xp: 90, listed: true },
    { userId: 'u1', nickname: 'Ana', xp: 40, listed: true },
  ]);
  const useCase = new GetWeeklyRankingUseCase(
    kit.database,
    kit.clock,
    users,
    new RankingBoard(repository),
    kit.trails,
  );
  const ready = enroll
    ? kit.database.transaction((tx) => kit.trails.enroll(tx, 'u1', 'eixo-prova', kit.clock.now()))
    : Promise.resolve();
  return { ...kit, repository, useCase, ready };
}

it('ranks the user and describes when the week resets', async () => {
  const { useCase, ready } = setup();
  await ready;
  const ranking = await useCase.execute('u1', 'current');
  expect(ranking).toMatchObject({
    resetsAt: '2026-10-26T03:00:00.000Z',
    resetsInDays: 5,
    me: { position: 2, nickname: 'Ana', xp: 40, isMe: true },
    target: { position: 1, xpNeeded: 51 },
    nextTaskXp: 30,
  });
  expect(ranking.top).toHaveLength(2);
});

it('has no next task xp without enrollment', async () => {
  const { useCase } = setup(false);
  expect((await useCase.execute('u1', 'current')).nextTaskXp).toBeNull();
});

it('keeps the next reset when the last week is requested', async () => {
  const { useCase, repository, ready } = setup();
  await ready;
  const ranking = await useCase.execute('u1', 'last');
  expect(ranking.resetsAt).toBe('2026-10-26T03:00:00.000Z');
  expect(repository.requested[0]?.start).toEqual(new Date('2026-10-12T03:00:00.000Z'));
});

it('never reports less than one day to reset', async () => {
  const { useCase, clock, ready } = setup();
  await ready;
  clock.advance(4 * 24 * 3600 * 1000 + 11.5 * 3600 * 1000);
  expect((await useCase.execute('u1', 'current')).resetsInDays).toBe(1);
});

it('fails with unauthenticated when the user vanished', async () => {
  const { useCase } = setup();
  await expect(useCase.execute('gone', 'current')).rejects.toMatchObject({
    status: 401,
    code: 'unauthenticated',
  });
});
