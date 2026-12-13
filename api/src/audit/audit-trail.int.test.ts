import { createTestApp } from '../../test/app';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { DatabaseService } from '../database/database.service';
import { AuditTrail, type AuditEntry } from './audit-trail';
import { PrismaAuditRepository } from './repositories/prisma-audit.repository';

let db: TestDatabase;
let database: DatabaseService;
let trail: AuditTrail;

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  trail = new AuditTrail(new PrismaAuditRepository());
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function minute(offset: number): Date {
  return new Date(Date.UTC(2026, 9, 24, 15, offset));
}

function entry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    actorId: 'm1',
    actorRole: 'founder',
    action: 'mentorship.verified',
    targetType: 'mentorship',
    targetId: 'u1',
    requestId: 'req-1',
    at: minute(0),
    ...overrides,
  };
}

async function recordAll(entries: AuditEntry[]): Promise<string[]> {
  return database.transaction(async (tx) => {
    const ids: string[] = [];
    for (const item of entries) ids.push((await trail.record(tx, item)).id);
    return ids;
  });
}

async function listIds(
  filter: Parameters<AuditTrail['list']>[1],
  limit = 50,
  cursor: string | null = null,
) {
  const page = await database.transaction((tx) => trail.list(tx, filter, { cursor, limit }));
  return { ids: page.items.map((item) => item.id), nextCursor: page.nextCursor };
}

it('stores the event with its snapshots inside the caller transaction', async () => {
  const [id] = await recordAll([
    entry({
      reason: 'perfil ok',
      before: { status: 'pending', version: 1 },
      after: { version: 2 },
    }),
  ]);
  const page = await database.transaction((tx) => trail.list(tx, {}, { cursor: null, limit: 5 }));
  expect(page.items).toEqual([
    {
      ...entry(),
      id,
      reason: 'perfil ok',
      before: { status: 'pending', version: 1 },
      after: { version: 2 },
    },
  ]);
});

it('leaves no event when the caller rolls back', async () => {
  await expect(
    database.transaction(async (tx) => {
      await trail.record(tx, entry());
      throw new Error('caller failed');
    }),
  ).rejects.toThrow('caller failed');
  expect((await listIds({})).ids).toEqual([]);
});

it('filters by actor, action, target and period', async () => {
  const [byCarla, otherAction, otherTarget, early, late] = await recordAll([
    entry({ actorId: 'carla', at: minute(1) }),
    entry({ action: 'mentorship.refused', at: minute(2) }),
    entry({ targetType: 'mentor_trail', targetId: 't1', at: minute(3) }),
    entry({ at: minute(4) }),
    entry({ actorId: null, actorRole: null, at: minute(10) }),
  ]);
  expect((await listIds({ actorId: 'carla' })).ids).toEqual([byCarla]);
  expect((await listIds({ action: 'mentorship.refused' })).ids).toEqual([otherAction]);
  expect((await listIds({ targetType: 'mentor_trail', targetId: 't1' })).ids).toEqual([
    otherTarget,
  ]);
  expect((await listIds({ from: minute(4), to: minute(4) })).ids).toEqual([early]);
  expect((await listIds({ from: minute(5) })).ids).toEqual([late]);
  expect((await listIds({ to: minute(1) })).ids).toEqual([byCarla]);
});

it('pages with a stable cursor even when events share the same instant', async () => {
  const ids = await recordAll(Array.from({ length: 5 }, () => entry()));
  const expected = [...ids].sort().reverse();
  const first = await listIds({}, 2);
  const second = await listIds({}, 2, first.nextCursor);
  await recordAll([entry({ at: minute(30) })]);
  const third = await listIds({}, 2, second.nextCursor);
  expect([...first.ids, ...second.ids, ...third.ids]).toEqual(expected);
  expect(third.nextCursor).toBeNull();
});

it('is available from the application container', async () => {
  const testApp = await createTestApp();
  try {
    expect(testApp.app.get(AuditTrail)).toBeInstanceOf(AuditTrail);
  } finally {
    await testApp.close();
  }
});
