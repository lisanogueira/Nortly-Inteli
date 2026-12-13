import { auditKit } from '../../test/audit-setup';
import type { AuditEntry } from './audit-trail';

function entry(overrides: Partial<AuditEntry> = {}): AuditEntry {
  return {
    actorId: 'm1',
    actorRole: 'founder',
    action: 'mentorship.verified',
    targetType: 'mentorship',
    targetId: 'u1',
    requestId: 'req-1',
    at: new Date('2026-10-24T15:00:00Z'),
    ...overrides,
  };
}

function minute(offset: number): Date {
  return new Date(Date.UTC(2026, 9, 24, 15, offset));
}

it('records the entry with a new id and null optional fields', async () => {
  const { audits, auditTrail, database } = auditKit();
  const event = await database.transaction((tx) => auditTrail.record(tx, entry()));
  expect(event.id).toMatch(/^[0-9a-z]{26}$/);
  expect(audits.events).toEqual([
    { ...entry(), id: event.id, reason: null, before: null, after: null },
  ]);
});

it('keeps reason and snapshots', async () => {
  const { audits, auditTrail, database } = auditKit();
  await database.transaction((tx) =>
    auditTrail.record(
      tx,
      entry({ reason: 'ok', before: { status: 'pending', version: 1 }, after: { version: 2 } }),
    ),
  );
  expect(audits.events[0]).toMatchObject({
    reason: 'ok',
    before: { status: 'pending', version: 1 },
    after: { version: 2 },
  });
});

it('pages newest first and stops when nothing is left', async () => {
  const { auditTrail, database } = auditKit();
  const recorded = await database.transaction(async (tx) => {
    const events = [];
    for (const offset of [1, 2, 3]) {
      events.push(await auditTrail.record(tx, entry({ at: minute(offset) })));
    }
    return events;
  });
  const first = await database.transaction((tx) =>
    auditTrail.list(tx, {}, { cursor: null, limit: 2 }),
  );
  expect(first.items.map((item) => item.id)).toEqual([recorded[2]?.id, recorded[1]?.id]);
  expect(first.nextCursor).not.toBeNull();
  const second = await database.transaction((tx) =>
    auditTrail.list(tx, {}, { cursor: first.nextCursor, limit: 2 }),
  );
  expect(second.items.map((item) => item.id)).toEqual([recorded[0]?.id]);
  expect(second.nextCursor).toBeNull();
});

it('returns no cursor when the page is exactly full', async () => {
  const { auditTrail, database } = auditKit();
  await database.transaction((tx) => auditTrail.record(tx, entry()));
  const page = await database.transaction((tx) =>
    auditTrail.list(tx, {}, { cursor: null, limit: 1 }),
  );
  expect(page.items).toHaveLength(1);
  expect(page.nextCursor).toBeNull();
});

it('rejects an invalid cursor', async () => {
  const { auditTrail, database } = auditKit();
  await expect(
    database.transaction((tx) => auditTrail.list(tx, {}, { cursor: 'nope', limit: 10 })),
  ).rejects.toMatchObject({ status: 422, code: 'invalid_query' });
});
