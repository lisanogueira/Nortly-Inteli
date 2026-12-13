import { staffKit } from '../../test/staff-setup';
import { hashToken } from '../common/ids';
import { csrfTokenFor } from './staff-sessions';

const minute = 60_000;

async function opened(
  kit: ReturnType<typeof staffKit>,
  stage: 'mfa_pending' | 'active' = 'mfa_pending',
) {
  const member = await kit.addMember();
  const issued = await kit.database.transaction((tx) =>
    kit.staffSessions.open(tx, { memberId: member.id, at: kit.clock.now(), stage }),
  );
  return { member, issued };
}

function find(kit: ReturnType<typeof staffKit>, token: string) {
  return kit.database.transaction((tx) => kit.staffSessions.findActive(tx, token, kit.clock.now()));
}

describe('open', () => {
  it('stores only hashes and starts in mfa_pending with an 8-hour limit', async () => {
    const kit = staffKit();
    const { member, issued } = await opened(kit);
    const stored = kit.sessions.get(issued.session.id);
    expect(stored).toMatchObject({
      memberId: member.id,
      stage: 'mfa_pending',
      mfaFailures: 0,
      mfaVerifiedAt: null,
      tokenHash: hashToken(issued.token),
      csrfTokenHash: hashToken(issued.csrfToken),
      lastActivityAt: kit.clock.now(),
      createdAt: kit.clock.now(),
      absoluteExpiresAt: new Date(kit.clock.now().getTime() + 8 * 60 * minute),
      revokedAt: null,
    });
    expect(issued.csrfToken).toBe(csrfTokenFor(issued.token));
    expect(issued.csrfToken).not.toBe(issued.token);
  });

  it('can open an active session', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit, 'active');
    expect(issued.session.stage).toBe('active');
  });
});

describe('findActive', () => {
  it('finds the session with its member by the raw token', async () => {
    const kit = staffKit();
    const { member, issued } = await opened(kit);
    const found = await find(kit, issued.token);
    expect(found?.session.id).toBe(issued.session.id);
    expect(found?.member.id).toBe(member.id);
  });

  it('ignores unknown and empty tokens', async () => {
    const kit = staffKit();
    await opened(kit);
    expect(await find(kit, 'unknown')).toBeNull();
    expect(await find(kit, '')).toBeNull();
  });

  it('expires after 30 idle minutes', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit);
    kit.clock.advance(29 * minute);
    expect(await find(kit, issued.token)).not.toBeNull();
    kit.clock.advance(minute);
    expect(await find(kit, issued.token)).toBeNull();
  });

  it('expires after 8 hours even with activity', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit);
    kit.clock.advance(8 * 60 * minute - 1);
    await kit.sessions.updateActivity(null, issued.session.id, kit.clock.now());
    expect(await find(kit, issued.token)).not.toBeNull();
    kit.clock.advance(1);
    expect(await find(kit, issued.token)).toBeNull();
  });

  it('expires when revoked or when the member is revoked', async () => {
    const kit = staffKit();
    const first = await opened(kit);
    await kit.database.transaction((tx) =>
      kit.staffSessions.revoke(tx, first.issued.session.id, kit.clock.now()),
    );
    expect(await find(kit, first.issued.token)).toBeNull();

    const second = await opened(kit);
    kit.members.revoke(second.member.id, kit.clock.now());
    expect(await find(kit, second.issued.token)).toBeNull();
  });
});

describe('touch', () => {
  it('writes activity at most once per minute', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit);
    const touch = () =>
      kit.database.transaction((tx) =>
        kit.staffSessions.touch(tx, issued.session, kit.clock.now()),
      );
    kit.clock.advance(30_000);
    expect(await touch()).toBe(false);
    expect(kit.sessions.activityWrites).toBe(0);
    kit.clock.advance(30_000);
    expect(await touch()).toBe(true);
    expect(kit.sessions.get(issued.session.id)?.lastActivityAt).toEqual(kit.clock.now());
    expect(kit.sessions.activityWrites).toBe(1);
  });
});

describe('rotate', () => {
  it('replaces the token and the csrf token', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit);
    const rotated = await kit.database.transaction((tx) =>
      kit.staffSessions.rotate(tx, issued.session.id),
    );
    expect(rotated.token).not.toBe(issued.token);
    expect(rotated.csrfToken).toBe(csrfTokenFor(rotated.token));
    expect(kit.sessions.get(issued.session.id)).toMatchObject({
      tokenHash: hashToken(rotated.token),
      csrfTokenHash: hashToken(rotated.csrfToken),
    });
    expect(await find(kit, issued.token)).toBeNull();
    expect((await find(kit, rotated.token))?.session.id).toBe(issued.session.id);
  });
});

describe('csrfMatches', () => {
  it('accepts only the csrf token of the session', async () => {
    const kit = staffKit();
    const { issued } = await opened(kit);
    expect(kit.staffSessions.csrfMatches(issued.session, issued.csrfToken)).toBe(true);
    expect(kit.staffSessions.csrfMatches(issued.session, issued.token)).toBe(false);
    expect(kit.staffSessions.csrfMatches(issued.session, undefined)).toBe(false);
    expect(kit.staffSessions.csrfMatches(issued.session, '')).toBe(false);
  });
});

describe('revokeAllFor', () => {
  it('revokes every live session of the member except the given one', async () => {
    const kit = staffKit();
    const member = await kit.addMember();
    const other = await kit.addMember();
    const at = kit.clock.now();
    const [kept, dropped, foreign] = await kit.database.transaction(async (tx) => [
      await kit.staffSessions.open(tx, { memberId: member.id, at }),
      await kit.staffSessions.open(tx, { memberId: member.id, at }),
      await kit.staffSessions.open(tx, { memberId: other.id, at }),
    ]);
    const count = await kit.database.transaction((tx) =>
      kit.staffSessions.revokeAllFor(tx, member.id, at, { except: kept.session.id }),
    );
    expect(count).toBe(1);
    expect(kit.sessions.get(dropped.session.id)?.revokedAt).toEqual(at);
    expect(kit.sessions.get(kept.session.id)?.revokedAt).toBeNull();
    expect(kit.sessions.get(foreign.session.id)?.revokedAt).toBeNull();

    const all = await kit.database.transaction((tx) =>
      kit.staffSessions.revokeAllFor(tx, member.id, at),
    );
    expect(all).toBe(1);
    expect(kit.sessions.get(kept.session.id)?.revokedAt).toEqual(at);
  });
});
