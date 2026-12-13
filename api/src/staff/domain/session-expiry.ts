import { productRules } from '../../config/product-rules';

const minuteMs = 60_000;
const hourMs = 60 * minuteMs;

export type StaffSessionExpiry = 'idle' | 'absolute' | 'revoked' | 'member_revoked';

export interface ExpiringSession {
  lastActivityAt: Date;
  absoluteExpiresAt: Date;
  revokedAt: Date | null;
}

export interface SessionOwner {
  status: 'active' | 'revoked';
}

export function idleExpiresAt(session: Pick<ExpiringSession, 'lastActivityAt'>): Date {
  return new Date(session.lastActivityAt.getTime() + productRules.adminIdleMinutes * minuteMs);
}

export function absoluteExpiresAt(openedAt: Date): Date {
  return new Date(openedAt.getTime() + productRules.adminAbsoluteHours * hourMs);
}

export function sessionExpiry(
  session: ExpiringSession,
  member: SessionOwner,
  at: Date,
): StaffSessionExpiry | null {
  if (session.revokedAt !== null) return 'revoked';
  if (member.status !== 'active') return 'member_revoked';
  if (at.getTime() >= session.absoluteExpiresAt.getTime()) return 'absolute';
  if (at.getTime() >= idleExpiresAt(session).getTime()) return 'idle';
  return null;
}

export function recentMfaUntil(mfaVerifiedAt: Date | null): Date | null {
  if (mfaVerifiedAt === null) return null;
  return new Date(mfaVerifiedAt.getTime() + productRules.adminRecentMfaMinutes * minuteMs);
}

export function hasRecentMfa(mfaVerifiedAt: Date | null, at: Date): boolean {
  const until = recentMfaUntil(mfaVerifiedAt);
  return until !== null && at.getTime() < until.getTime();
}

export function activityTouchDue(lastActivityAt: Date, at: Date): boolean {
  return at.getTime() - lastActivityAt.getTime() >= minuteMs;
}
