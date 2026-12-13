import { createTestDatabase, type TestDatabase } from '../../test/postgres';
import { hashToken, newId } from '../common/ids';
import { DatabaseService } from '../database/database.service';
import { PrismaStaffMemberRepository } from './repositories/prisma-staff-member.repository';
import { PrismaStaffSessionRepository } from './repositories/prisma-staff-session.repository';
import { csrfTokenFor, StaffSessions } from './staff-sessions';

let db: TestDatabase;
let database: DatabaseService;
let staffSessions: StaffSessions;
const members = new PrismaStaffMemberRepository();

const start = new Date('2026-10-24T15:00:00Z');

function minutes(count: number): Date {
  return new Date(start.getTime() + count * 60_000);
}

beforeEach(async () => {
  db = await createTestDatabase();
  database = new DatabaseService({ DATABASE_URL: db.url });
  staffSessions = new StaffSessions(new PrismaStaffSessionRepository());
});

afterEach(async () => {
  await database.end();
  await db.drop();
});

async function addMember(): Promise<string> {
  const id = newId();
  await database.transaction((tx) =>
    members.insert(tx, {
      id,
      email: `${id}@nortly.dev`,
      name: 'Fundadora',
      role: 'founder',
      createdAt: start,
    }),
  );
  return id;
}

function open(memberId: string, at: Date = start) {
  return database.transaction((tx) => staffSessions.open(tx, { memberId, at }));
}

function find(token: string, at: Date) {
  return database.transaction((tx) => staffSessions.findActive(tx, token, at));
}

it('opens a session and finds it with its member in one lookup', async () => {
  const memberId = await addMember();
  const issued = await open(memberId);
  const found = await find(issued.token, minutes(1));
  expect(found?.session).toEqual(issued.session);
  expect(found?.member).toMatchObject({ id: memberId, role: 'founder', status: 'active' });
  expect(await database.transaction((tx) => members.findById(tx, memberId))).toMatchObject({
    id: memberId,
    googleSubject: null,
    revokedAt: null,
  });
});

it('expires by inactivity, absolute limit, revocation and revoked member', async () => {
  const memberId = await addMember();
  const idle = await open(memberId);
  expect(await find(idle.token, minutes(29))).not.toBeNull();
  expect(await find(idle.token, minutes(30))).toBeNull();

  const busy = await open(memberId);
  await database.transaction((tx) => staffSessions.touch(tx, busy.session, minutes(8 * 60 - 10)));
  expect(await find(busy.token, minutes(8 * 60 - 1))).not.toBeNull();
  expect(await find(busy.token, minutes(8 * 60))).toBeNull();

  const revoked = await open(memberId);
  await database.transaction((tx) => staffSessions.revoke(tx, revoked.session.id, minutes(1)));
  expect(await find(revoked.token, minutes(2))).toBeNull();

  const live = await open(memberId);
  await database.transaction((tx) =>
    tx.staffMember.update({
      where: { id: memberId },
      data: { status: 'revoked', revokedAt: minutes(1) },
    }),
  );
  expect(await find(live.token, minutes(2))).toBeNull();
});

it('touches activity at most once per minute', async () => {
  const memberId = await addMember();
  const issued = await open(memberId);
  const touched = await database.transaction((tx) =>
    staffSessions.touch(tx, issued.session, new Date(start.getTime() + 59_000)),
  );
  expect(touched).toBe(false);
  expect((await find(issued.token, minutes(1)))?.session.lastActivityAt).toEqual(start);
  await database.transaction((tx) => staffSessions.touch(tx, issued.session, minutes(5)));
  expect((await find(issued.token, minutes(6)))?.session.lastActivityAt).toEqual(minutes(5));
});

it('rotates both the session and the csrf token hashes', async () => {
  const memberId = await addMember();
  const issued = await open(memberId);
  const rotated = await database.transaction((tx) => staffSessions.rotate(tx, issued.session.id));
  expect(await find(issued.token, minutes(1))).toBeNull();
  const found = await find(rotated.token, minutes(1));
  expect(found?.session).toMatchObject({
    id: issued.session.id,
    tokenHash: hashToken(rotated.token),
    csrfTokenHash: hashToken(csrfTokenFor(rotated.token)),
  });
  expect(found && staffSessions.csrfMatches(found.session, rotated.csrfToken)).toBe(true);
  expect(found && staffSessions.csrfMatches(found.session, issued.csrfToken)).toBe(false);
});

it('revokes all sessions of a member except the given one', async () => {
  const memberId = await addMember();
  const otherId = await addMember();
  const kept = await open(memberId);
  const dropped = await open(memberId);
  const foreign = await open(otherId);
  const count = await database.transaction((tx) =>
    staffSessions.revokeAllFor(tx, memberId, minutes(1), { except: kept.session.id }),
  );
  expect(count).toBe(1);
  expect(await find(kept.token, minutes(2))).not.toBeNull();
  expect(await find(dropped.token, minutes(2))).toBeNull();
  expect(await find(foreign.token, minutes(2))).not.toBeNull();
  const again = await database.transaction((tx) =>
    staffSessions.revokeAllFor(tx, memberId, minutes(3)),
  );
  expect(again).toBe(1);
  expect(await find(kept.token, minutes(4))).toBeNull();
});
