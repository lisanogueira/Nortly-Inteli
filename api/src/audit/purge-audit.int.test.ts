import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { DatabaseService } from '../database/database.service';
import { AuditTrail } from './audit-trail';
import { PrismaAuditRepository } from './repositories/prisma-audit.repository';
import { PurgeAuditUseCase } from './use-cases/purge-audit.use-case';

let db: TestDatabase;
let database: DatabaseService;
let trail: AuditTrail;
let useCase: PurgeAuditUseCase;

const now = new Date('2026-10-26T15:00:00Z');
const day = 86_400_000;

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  const repository = new PrismaAuditRepository();
  trail = new AuditTrail(repository);
  useCase = new PurgeAuditUseCase(database, repository);
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function record(action: string, at: Date) {
  return database.transaction((tx) =>
    trail.record(tx, {
      actorId: null,
      actorRole: null,
      action,
      targetType: 'case',
      targetId: action,
      requestId: null,
      at,
    }),
  );
}

it('deletes only the events older than 365 days', async () => {
  await record('old', new Date(now.getTime() - 400 * day));
  await record('just-expired', new Date(now.getTime() - 366 * day));
  await record('inside', new Date(now.getTime() - 364 * day));
  await record('recent', new Date(now.getTime() - day));
  await expect(useCase.execute(now)).resolves.toBe(2);
  const remaining = await database.transaction((tx) =>
    tx.auditEvent.findMany({ orderBy: { action: 'asc' } }),
  );
  expect(remaining.map((event) => event.action)).toEqual(['inside', 'recent']);
});

it('is safe to run twice', async () => {
  await record('old', new Date(now.getTime() - 400 * day));
  await expect(useCase.execute(now)).resolves.toBe(1);
  await expect(useCase.execute(now)).resolves.toBe(0);
});
