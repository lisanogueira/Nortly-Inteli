import { staffKit } from '../../../test/staff-setup';
import { PurgeStaffSessionsUseCase } from './purge-staff-sessions.use-case';

const minute = 60_000;
const day = 86_400_000;

async function setup() {
  const kit = staffKit();
  const member = await kit.addMember();
  const purge = new PurgeStaffSessionsUseCase(kit.database, kit.sessions);
  const now = kit.clock.now();
  async function sessionWith(dates: {
    lastActivityAt?: Date;
    absoluteExpiresAt?: Date;
    revokedAt?: Date | null;
  }): Promise<string> {
    const issued = await kit.openSession(member.id);
    kit.sessions.sessions.set(issued.session.id, { ...issued.session, ...dates });
    return issued.session.id;
  }
  return { kit, purge, now, sessionWith };
}

it('deletes sessions whose absolute expiry passed more than seven days ago', async () => {
  const { kit, purge, now, sessionWith } = await setup();
  const old = await sessionWith({
    lastActivityAt: new Date(now.getTime() - 8 * day),
    absoluteExpiresAt: new Date(now.getTime() - 7 * day - minute),
  });
  const recent = await sessionWith({
    lastActivityAt: new Date(now.getTime() - 7 * day + minute),
    absoluteExpiresAt: new Date(now.getTime() - 7 * day + minute),
  });
  await expect(purge.execute(now)).resolves.toBe(1);
  expect(kit.sessions.get(old)).toBeUndefined();
  expect(kit.sessions.get(recent)).toBeDefined();
});

it('deletes sessions revoked more than seven days ago and keeps recent revocations', async () => {
  const { kit, purge, now, sessionWith } = await setup();
  const old = await sessionWith({ revokedAt: new Date(now.getTime() - 7 * day - minute) });
  const recent = await sessionWith({ revokedAt: new Date(now.getTime() - 6 * day) });
  await expect(purge.execute(now)).resolves.toBe(1);
  expect(kit.sessions.get(old)).toBeUndefined();
  expect(kit.sessions.get(recent)).toBeDefined();
});

it('deletes idle sessions only after the idle expiry is seven days old', async () => {
  const { kit, purge, now, sessionWith } = await setup();
  const idleLongAgo = await sessionWith({
    lastActivityAt: new Date(now.getTime() - 7 * day - 31 * minute),
  });
  const idleNotYetDue = await sessionWith({
    lastActivityAt: new Date(now.getTime() - 7 * day - 29 * minute),
  });
  await expect(purge.execute(now)).resolves.toBe(1);
  expect(kit.sessions.get(idleLongAgo)).toBeUndefined();
  expect(kit.sessions.get(idleNotYetDue)).toBeDefined();
});

it('keeps active sessions', async () => {
  const { kit, purge, now, sessionWith } = await setup();
  const active = await sessionWith({});
  await expect(purge.execute(now)).resolves.toBe(0);
  expect(kit.sessions.get(active)).toBeDefined();
});
