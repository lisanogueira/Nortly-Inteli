import { reportOf } from '../../test/moderation-setup';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { DatabaseService } from '../database/database.service';
import { ModerationCaseDecisions } from './moderation-case-decisions';
import { ModerationCases } from './moderation-cases';
import { PrismaModerationCaseRepository } from './repositories/prisma-moderation-case.repository';

let db: TestDatabase;
let database: DatabaseService;
let moderation: ModerationCases;
let decisions: ModerationCaseDecisions;

const at = new Date('2026-10-26T15:00:00Z');

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  const repository = new PrismaModerationCaseRepository();
  moderation = new ModerationCases(repository);
  decisions = new ModerationCaseDecisions(repository, moderation);
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function open(input = reportOf(), when = at) {
  return database.transaction((tx) => moderation.open(tx, input, when));
}

it('groups three reports of the same target into one case with the first deadline', async () => {
  await open(reportOf({ reason: 'spam' }));
  await open(reportOf({ reason: 'offensive' }), new Date('2026-10-26T18:00:00Z'));
  const third = await open(reportOf({ reason: 'spam' }), new Date('2026-10-27T09:00:00Z'));
  expect(third.reportCount).toBe(3);
  expect(third.reasons).toMatchObject({ spam: 2, offensive: 1 });
  expect(third.dueAt).toEqual(new Date('2026-10-28T15:00:00Z'));
  await expect(database.transaction((tx) => tx.moderationCase.count())).resolves.toBe(1);
});

it('keeps a single case when two reports arrive at the same time', async () => {
  const results = await Promise.all([open(), open()]);
  expect(new Set(results.map((row) => row.id)).size).toBe(1);
  const stored = await database.transaction((tx) => tx.moderationCase.findMany());
  expect(stored).toHaveLength(1);
  expect(stored[0]?.reportCount).toBe(2);
});

it('forgets the author and the evidence', async () => {
  const record = await open();
  await database.transaction((tx) => moderation.forgetAuthor(tx, 'author-1'));
  const stored = await database.transaction((tx) => moderation.find(tx, record.id));
  expect(stored).toMatchObject({ authorId: null, evidence: null });
});

it('resolves with the version check and rejects a stale version', async () => {
  const record = await open();
  const decision = (version: number) =>
    database.transaction((tx) =>
      decisions.decide(
        tx,
        {
          caseId: record.id,
          version,
          action: 'ignore',
          resolution: 'ignored',
          reason: 'Sem infração',
          actorId: 'staff-1',
          sanctionId: null,
        },
        at,
      ),
    );
  await expect(decision(9)).rejects.toMatchObject({ code: 'stale_version' });
  const outcome = await decision(1);
  expect(outcome.record).toMatchObject({ status: 'resolved', version: 2 });
  const history = await database.transaction((tx) => moderation.decisions(tx, record.id));
  expect(history).toHaveLength(1);
});

it('purges evidence only from cases resolved long ago and lists by deadline', async () => {
  const old = await open(reportOf({ target: { type: 'post', id: 'old' } }));
  const live = await open(reportOf({ target: { type: 'post', id: 'live' } }));
  await database.transaction((tx) =>
    decisions.decide(
      tx,
      {
        caseId: old.id,
        version: 1,
        action: 'ignore',
        resolution: 'ignored',
        reason: 'Sem infração',
        actorId: 'staff-1',
        sanctionId: null,
      },
      new Date('2026-09-01T00:00:00Z'),
    ),
  );
  const purged = await database.transaction((tx) => moderation.purgeEvidence(tx, at));
  expect(purged).toBe(1);
  const page = await database.transaction((tx) =>
    moderation.list(
      tx,
      { status: 'open', targetType: null, overdue: false, cursor: null, limit: 10 },
      at,
    ),
  );
  expect(page.items.map((row) => row.id)).toEqual([live.id]);
  expect(page.items[0]?.evidence).not.toBeNull();
});
