import { reportOf } from '../../test/moderation-setup';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { DatabaseService } from '../database/database.service';
import { ModerationCaseDecisions } from './moderation-case-decisions';
import { ModerationCases } from './moderation-cases';
import { PrismaModerationCaseRepository } from './repositories/prisma-moderation-case.repository';
import { PurgeEvidenceUseCase } from './use-cases/purge-evidence.use-case';

let db: TestDatabase;
let database: DatabaseService;
let moderation: ModerationCases;
let decisions: ModerationCaseDecisions;
let useCase: PurgeEvidenceUseCase;

const now = new Date('2026-10-26T15:00:00Z');
const day = 86_400_000;

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  const repository = new PrismaModerationCaseRepository();
  moderation = new ModerationCases(repository);
  decisions = new ModerationCaseDecisions(repository, moderation);
  useCase = new PurgeEvidenceUseCase(database, moderation);
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function openCase(id: string) {
  return database.transaction((tx) =>
    moderation.open(
      tx,
      reportOf({ target: { type: 'post', id } }),
      new Date(now.getTime() - 60 * day),
    ),
  );
}

function resolve(caseId: string, at: Date) {
  return database.transaction((tx) =>
    decisions.decide(
      tx,
      {
        caseId,
        version: 1,
        action: 'ignore',
        resolution: 'ignored',
        reason: 'Sem infração',
        actorId: 'staff-1',
        sanctionId: null,
      },
      at,
    ),
  );
}

it('purges the evidence of cases resolved long ago and keeps open and recent ones', async () => {
  const open = await openCase('open');
  const old = await openCase('old');
  const recent = await openCase('recent');
  await resolve(old.id, new Date(now.getTime() - 31 * day));
  await resolve(recent.id, new Date(now.getTime() - 5 * day));
  await expect(useCase.execute(now)).resolves.toBe(1);
  const rows = await database.transaction((tx) => tx.moderationCase.findMany());
  const byId = (id: string) => rows.find((row) => row.id === id);
  expect(byId(old.id)).toMatchObject({ evidence: null, evidencePurgedAt: now });
  expect(byId(recent.id)?.evidence).not.toBeNull();
  expect(byId(open.id)?.evidence).not.toBeNull();
  await expect(useCase.execute(now)).resolves.toBe(0);
});
