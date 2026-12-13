import { z } from 'zod';
import { auditKit } from '../../test/audit-setup';
import type { IdempotencyRequest } from './idempotency-ledger';

const decisionSchema = z.object({ status: z.string(), version: z.number() });

function request(overrides: Partial<IdempotencyRequest> = {}): IdempotencyRequest {
  return {
    memberId: 'm1',
    key: 'key-12345',
    scope: 'mentorship.decide',
    payloadHash: 'hash-1',
    ...overrides,
  };
}

function counter() {
  let calls = 0;
  return {
    get calls() {
      return calls;
    },
    fn: () => {
      calls += 1;
      return Promise.resolve({ status: 'verified', version: calls + 1, at: new Date(0) });
    },
  };
}

it('runs the work once, locks the key and stores the JSON response', async () => {
  const { idempotency, idempotencyLedger, database, clock } = auditKit();
  const work = counter();
  const response = await database.transaction((tx) =>
    idempotencyLedger.run(tx, request(), work.fn, decisionSchema),
  );
  expect(response).toEqual({ status: 'verified', version: 2, at: new Date(0) });
  expect(work.calls).toBe(1);
  expect(idempotency.locks).toEqual(['idem:m1:key-12345']);
  expect(idempotency.records).toEqual([
    {
      ...request(),
      response: { status: 'verified', version: 2, at: '1970-01-01T00:00:00.000Z' },
      createdAt: clock.now(),
    },
  ]);
});

it('replays the stored response for the same key and payload', async () => {
  const { idempotencyLedger, database } = auditKit();
  const work = counter();
  await database.transaction((tx) => idempotencyLedger.run(tx, request(), work.fn, decisionSchema));
  const replay = await database.transaction((tx) =>
    idempotencyLedger.run(tx, request(), work.fn, decisionSchema),
  );
  expect(replay).toEqual({ status: 'verified', version: 2 });
  expect(work.calls).toBe(1);
});

it('refuses the same key with a different payload or scope', async () => {
  const { idempotencyLedger, database } = auditKit();
  const work = counter();
  await database.transaction((tx) => idempotencyLedger.run(tx, request(), work.fn, decisionSchema));
  for (const changed of [{ payloadHash: 'hash-2' }, { scope: 'mentor_trail.decide' }]) {
    await expect(
      database.transaction((tx) =>
        idempotencyLedger.run(tx, request(changed), work.fn, decisionSchema),
      ),
    ).rejects.toMatchObject({ status: 409, code: 'idempotency_conflict' });
  }
  expect(work.calls).toBe(1);
});

it('keeps keys apart per member', async () => {
  const { idempotencyLedger, database } = auditKit();
  const work = counter();
  await database.transaction((tx) => idempotencyLedger.run(tx, request(), work.fn, decisionSchema));
  await database.transaction((tx) =>
    idempotencyLedger.run(
      tx,
      request({ memberId: 'm2', payloadHash: 'other' }),
      work.fn,
      decisionSchema,
    ),
  );
  expect(work.calls).toBe(2);
});

it('stores nothing when the work fails', async () => {
  const { idempotency, idempotencyLedger, database } = auditKit();
  await expect(
    database.transaction((tx) =>
      idempotencyLedger.run(tx, request(), () => Promise.reject(new Error('boom')), decisionSchema),
    ),
  ).rejects.toThrow('boom');
  expect(idempotency.records).toEqual([]);
});
