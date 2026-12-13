import { createTestApp, type TestApp } from '../../test/app';
import { createStaffMember, setStaffSessionDates, staffAgentFor } from '../../test/staff';
import { PurgeIdempotencyUseCase } from '../audit';
import { DatabaseService } from '../database/database.service';
import type { StaffMemberRecord } from './interfaces/staff-member.repository';
import { PurgeStaffSessionsUseCase } from './use-cases/purge-staff-sessions.use-case';

const minute = 60_000;
const hour = 60 * minute;
const day = 24 * hour;

let testApp: TestApp;
let member: StaffMemberRecord;
const now = new Date();

function ago(milliseconds: number): Date {
  return new Date(now.getTime() - milliseconds);
}

beforeEach(async () => {
  testApp = await createTestApp();
  member = await createStaffMember(testApp, 'founder');
});

afterEach(async () => {
  await testApp.close();
});

function database(): DatabaseService {
  return testApp.app.get(DatabaseService);
}

async function sessionAt(dates: {
  lastActivityAt: Date;
  absoluteExpiresAt: Date;
  revokedAt?: Date;
}): Promise<string> {
  const { sessionId } = await staffAgentFor(testApp, member);
  await setStaffSessionDates(testApp, sessionId, {
    lastActivityAt: dates.lastActivityAt,
    absoluteExpiresAt: dates.absoluteExpiresAt,
  });
  if (dates.revokedAt) {
    const revokedAt = dates.revokedAt;
    await database().transaction((tx) =>
      tx.staffSession.update({ where: { id: sessionId }, data: { revokedAt } }),
    );
  }
  return sessionId;
}

function remainingSessions(): Promise<string[]> {
  return database().transaction(async (tx) =>
    (await tx.staffSession.findMany({ select: { id: true }, orderBy: { id: 'asc' } })).map(
      (row) => row.id,
    ),
  );
}

async function idempotencyRecordAt(key: string, createdAt: Date): Promise<void> {
  await database().transaction((tx) =>
    tx.idempotencyRecord.create({
      data: {
        memberId: member.id,
        key,
        scope: 'mentorship.decide',
        payloadHash: 'hash',
        response: { ok: true },
        createdAt,
      },
    }),
  );
}

function remainingKeys(): Promise<string[]> {
  return database().transaction(async (tx) =>
    (await tx.idempotencyRecord.findMany({ select: { key: true }, orderBy: { key: 'asc' } })).map(
      (row) => row.key,
    ),
  );
}

it('deletes only staff sessions that ended more than seven days ago', async () => {
  const expired = await sessionAt({
    lastActivityAt: ago(8 * day),
    absoluteExpiresAt: ago(7 * day + minute),
  });
  const revoked = await sessionAt({
    lastActivityAt: ago(7 * day + 5 * minute),
    absoluteExpiresAt: now,
    revokedAt: ago(7 * day + minute),
  });
  const idle = await sessionAt({
    lastActivityAt: ago(7 * day + 31 * minute),
    absoluteExpiresAt: ago(7 * day + 31 * minute - 8 * hour),
  });
  const recentlyExpired = await sessionAt({
    lastActivityAt: ago(7 * day - 8 * hour),
    absoluteExpiresAt: ago(7 * day - minute),
  });
  const recentlyRevoked = await sessionAt({
    lastActivityAt: ago(hour),
    absoluteExpiresAt: ago(-7 * hour),
    revokedAt: ago(6 * day),
  });
  const idleNotYetDue = await sessionAt({
    lastActivityAt: ago(7 * day + 29 * minute),
    absoluteExpiresAt: ago(7 * day + 29 * minute - 8 * hour),
  });
  const active = await sessionAt({ lastActivityAt: now, absoluteExpiresAt: ago(-8 * hour) });

  await expect(testApp.app.get(PurgeStaffSessionsUseCase).execute(now)).resolves.toBe(3);

  const remaining = await remainingSessions();
  expect(remaining).toEqual(
    [recentlyExpired, recentlyRevoked, idleNotYetDue, active].sort((a, b) => a.localeCompare(b)),
  );
  expect(remaining).not.toContain(expired);
  expect(remaining).not.toContain(revoked);
  expect(remaining).not.toContain(idle);
});

it('deletes only idempotency records older than twenty-four hours', async () => {
  await idempotencyRecordAt('old', ago(24 * hour + minute));
  await idempotencyRecordAt('fresh', ago(24 * hour - minute));

  await expect(testApp.app.get(PurgeIdempotencyUseCase).execute(now)).resolves.toBe(1);

  expect(await remainingKeys()).toEqual(['fresh']);
});
