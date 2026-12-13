import { z } from 'zod';
import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { systemClock } from '../common/clock';
import { newId } from '../common/ids';
import { DatabaseService } from '../database/database.service';
import { idempotencyPayloadHash } from './domain/payload-hash';
import { IdempotencyLedger, type IdempotencyRequest } from './idempotency-ledger';
import { PrismaIdempotencyRepository } from './repositories/prisma-idempotency.repository';

const responseSchema = z.object({ run: z.number(), at: z.string() });

let db: TestDatabase;
let database: DatabaseService;
let ledger: IdempotencyLedger;
let memberId: string;

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  ledger = new IdempotencyLedger(new PrismaIdempotencyRepository(), systemClock);
  memberId = newId();
  await database.transaction((tx) =>
    tx.staffMember.create({
      data: {
        id: memberId,
        email: 'fundador@nortly.dev',
        name: 'Fundador',
        role: 'founder',
        status: 'active',
        createdAt: new Date(),
      },
    }),
  );
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

function request(payload: unknown): IdempotencyRequest {
  return {
    memberId,
    key: 'decision-0001',
    scope: 'mentorship.decide',
    payloadHash: idempotencyPayloadHash(payload),
  };
}

function work() {
  let runs = 0;
  return {
    runs: () => runs,
    fn: async () => {
      runs += 1;
      await new Promise((done) => setTimeout(done, 50));
      return { run: runs, at: new Date('2026-10-24T12:00:00.000Z').toISOString() };
    },
  };
}

it('replays the stored response without running the work again', async () => {
  const counter = work();
  const first = await database.transaction((tx) =>
    ledger.run(tx, request({ version: 1 }), counter.fn, responseSchema),
  );
  const replay = await database.transaction((tx) =>
    ledger.run(tx, request({ version: 1 }), counter.fn, responseSchema),
  );
  expect(replay).toEqual(first);
  expect(counter.runs()).toBe(1);
});

it('answers 409 idempotency_conflict for a different payload', async () => {
  const counter = work();
  await database.transaction((tx) =>
    ledger.run(tx, request({ version: 1 }), counter.fn, responseSchema),
  );
  await expect(
    database.transaction((tx) =>
      ledger.run(tx, request({ version: 2 }), counter.fn, responseSchema),
    ),
  ).rejects.toMatchObject({ status: 409, code: 'idempotency_conflict' });
  expect(counter.runs()).toBe(1);
});

it('runs the work once for two simultaneous calls with the same key', async () => {
  const counter = work();
  const [left, right] = await Promise.all([
    database.transaction((tx) =>
      ledger.run(tx, request({ version: 1 }), counter.fn, responseSchema),
    ),
    database.transaction((tx) =>
      ledger.run(tx, request({ version: 1 }), counter.fn, responseSchema),
    ),
  ]);
  expect(counter.runs()).toBe(1);
  expect(left).toEqual(right);
  const stored = await database.transaction((tx) =>
    tx.idempotencyRecord.findMany({ where: { memberId } }),
  );
  expect(stored).toHaveLength(1);
});
