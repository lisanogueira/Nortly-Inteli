import {
  absoluteExpiresAt,
  activityTouchDue,
  hasRecentMfa,
  idleExpiresAt,
  recentMfaUntil,
  sessionExpiry,
  type ExpiringSession,
} from './session-expiry';

const start = new Date('2026-10-24T15:00:00Z');

function minutes(count: number): Date {
  return new Date(start.getTime() + count * 60_000);
}

function session(overrides: Partial<ExpiringSession> = {}): ExpiringSession {
  return {
    lastActivityAt: start,
    absoluteExpiresAt: absoluteExpiresAt(start),
    revokedAt: null,
    ...overrides,
  };
}

const activeMember = { status: 'active' } as const;

describe('sessionExpiry', () => {
  it('keeps a fresh session alive', () => {
    expect(sessionExpiry(session(), activeMember, minutes(29))).toBeNull();
  });

  it('expires after 30 minutes without activity', () => {
    expect(sessionExpiry(session(), activeMember, minutes(30))).toBe('idle');
    expect(sessionExpiry(session({ lastActivityAt: minutes(20) }), activeMember, minutes(49))).toBe(
      null,
    );
  });

  it('expires 8 hours after it was opened even with activity', () => {
    const busy = session({ lastActivityAt: minutes(8 * 60 - 1) });
    expect(sessionExpiry(busy, activeMember, minutes(8 * 60 - 1))).toBeNull();
    expect(sessionExpiry(busy, activeMember, minutes(8 * 60))).toBe('absolute');
  });

  it('expires when the session was revoked', () => {
    expect(sessionExpiry(session({ revokedAt: minutes(1) }), activeMember, minutes(2))).toBe(
      'revoked',
    );
  });

  it('expires when the member was revoked', () => {
    expect(sessionExpiry(session(), { status: 'revoked' }, minutes(1))).toBe('member_revoked');
  });
});

describe('deadlines', () => {
  it('computes the idle and absolute deadlines', () => {
    expect(idleExpiresAt(session({ lastActivityAt: minutes(5) }))).toEqual(minutes(35));
    expect(absoluteExpiresAt(start)).toEqual(minutes(8 * 60));
  });
});

describe('activityTouchDue', () => {
  it('writes activity at most once per minute', () => {
    expect(activityTouchDue(start, new Date(start.getTime() + 59_999))).toBe(false);
    expect(activityTouchDue(start, minutes(1))).toBe(true);
  });
});

describe('recent second factor', () => {
  it('lasts 10 minutes after the second factor', () => {
    expect(recentMfaUntil(start)).toEqual(minutes(10));
    expect(recentMfaUntil(null)).toBeNull();
    expect(hasRecentMfa(start, minutes(9))).toBe(true);
    expect(hasRecentMfa(start, minutes(10))).toBe(false);
    expect(hasRecentMfa(null, start)).toBe(false);
  });
});
