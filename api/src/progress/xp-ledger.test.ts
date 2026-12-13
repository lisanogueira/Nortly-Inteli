import { fakeDatabase } from '../../test/fakes/database';
import { FakeXpEventRepository } from '../../test/fakes/xp-event-repository';
import { type XpAward, XpLedger } from './xp-ledger';

const database = fakeDatabase();

function award(overrides: Partial<XpAward> = {}): XpAward {
  return {
    kind: 'task',
    sourceId: 'task-1',
    title: 'Tarefa',
    detail: 'Detalhe',
    xp: 30,
    occurredAt: new Date('2026-10-21T15:00:00Z'),
    ...overrides,
  };
}

it('awards once per source', async () => {
  const ledger = new XpLedger(new FakeXpEventRepository());
  const at = new Date('2026-10-21T15:00:00Z');
  const outcomes = await database.transaction(async (tx) => [
    await ledger.award(tx, 'u1', award()),
    await ledger.award(tx, 'u1', award()),
  ]);
  expect(outcomes).toEqual([true, false]);
  expect((await database.transaction((tx) => ledger.totals(tx, 'u1', at))).total).toBe(30);
});

it('keeps different kinds with the same source apart', async () => {
  const ledger = new XpLedger(new FakeXpEventRepository());
  await database.transaction(async (tx) => {
    await ledger.award(tx, 'u1', award());
    await ledger.award(tx, 'u1', award({ kind: 'stage', xp: 50 }));
  });
  const totals = await database.transaction((tx) =>
    ledger.totals(tx, 'u1', new Date('2026-10-21T15:00:00Z')),
  );
  expect(totals.total).toBe(80);
});

it('sums only events inside the Sao Paulo week for the weekly total', async () => {
  const ledger = new XpLedger(new FakeXpEventRepository());
  await database.transaction(async (tx) => {
    await ledger.award(
      tx,
      'u1',
      award({ sourceId: 'a', occurredAt: new Date('2026-10-19T02:59:00Z') }),
    );
    await ledger.award(
      tx,
      'u1',
      award({ sourceId: 'b', occurredAt: new Date('2026-10-19T03:00:00Z') }),
    );
  });
  const totals = await database.transaction((tx) =>
    ledger.totals(tx, 'u1', new Date('2026-10-21T12:00:00Z')),
  );
  expect(totals).toMatchObject({ total: 60, weekly: 30 });
});

it('derives the level from the total', async () => {
  const ledger = new XpLedger(new FakeXpEventRepository());
  await database.transaction((tx) => ledger.award(tx, 'u1', award({ xp: 100 })));
  const totals = await database.transaction((tx) =>
    ledger.totals(tx, 'u1', new Date('2026-10-21T15:00:00Z')),
  );
  expect(totals.level).toEqual({ level: 2, progressPercent: 0, toNextLevel: 150 });
});

it('keeps users apart', async () => {
  const ledger = new XpLedger(new FakeXpEventRepository());
  await database.transaction((tx) => ledger.award(tx, 'u1', award()));
  const totals = await database.transaction((tx) =>
    ledger.totals(tx, 'u2', new Date('2026-10-21T15:00:00Z')),
  );
  expect(totals.total).toBe(0);
});
