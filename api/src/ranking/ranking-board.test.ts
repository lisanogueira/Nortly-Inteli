import { fakeDatabase } from '../../test/fakes/database';
import { FakeWeeklyXpRepository } from '../../test/fakes/weekly-xp-repository';
import { RankingBoard } from './ranking-board';

const at = new Date('2026-10-21T15:00:00Z');
const me = { id: 'u1', name: 'Ana' };

it('reads the current Sao Paulo week', async () => {
  const repository = new FakeWeeklyXpRepository([
    { userId: 'u1', nickname: 'Ana', xp: 40, listed: true },
  ]);
  const ranked = await fakeDatabase().transaction((tx) =>
    new RankingBoard(repository).weekly(tx, me, 'current', at),
  );
  expect(repository.requested).toEqual([
    { start: new Date('2026-10-19T03:00:00.000Z'), end: new Date('2026-10-26T03:00:00.000Z') },
  ]);
  expect(ranked.me).toMatchObject({ position: 1, xp: 40 });
});

it('reads the previous week for last', async () => {
  const repository = new FakeWeeklyXpRepository();
  await fakeDatabase().transaction((tx) => new RankingBoard(repository).weekly(tx, me, 'last', at));
  expect(repository.requested).toEqual([
    { start: new Date('2026-10-12T03:00:00.000Z'), end: new Date('2026-10-19T03:00:00.000Z') },
  ]);
});
