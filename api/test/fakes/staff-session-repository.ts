import type { StaffMemberRecord } from '../../src/staff/interfaces/staff-member.repository';
import type {
  StaffSessionMfaState,
  StaffSessionPurgeCutoffs,
  StaffSessionRecord,
  StaffSessionRepository,
  StaffSessionWithMember,
} from '../../src/staff/interfaces/staff-session.repository';

export interface StaffMemberLookup {
  readonly members: ReadonlyMap<string, StaffMemberRecord>;
}

export class FakeStaffSessionRepository implements StaffSessionRepository {
  readonly sessions = new Map<string, StaffSessionRecord>();
  activityWrites = 0;

  constructor(private readonly directory: StaffMemberLookup) {}

  insert(_tx: unknown, session: StaffSessionRecord): Promise<void> {
    this.sessions.set(session.id, { ...session });
    return Promise.resolve();
  }

  findByTokenHash(_tx: unknown, tokenHash: string): Promise<StaffSessionWithMember | null> {
    const session = [...this.sessions.values()].find((row) => row.tokenHash === tokenHash);
    const member = session ? this.directory.members.get(session.memberId) : undefined;
    return Promise.resolve(
      session && member ? { session: { ...session }, member: { ...member } } : null,
    );
  }

  updateActivity(_tx: unknown, id: string, at: Date): Promise<void> {
    this.activityWrites += 1;
    this.patch(id, { lastActivityAt: at });
    return Promise.resolve();
  }

  replaceTokens(_tx: unknown, id: string, tokenHash: string, csrfTokenHash: string): Promise<void> {
    this.patch(id, { tokenHash, csrfTokenHash });
    return Promise.resolve();
  }

  setMfaState(_tx: unknown, id: string, state: StaffSessionMfaState): Promise<void> {
    this.patch(id, state);
    return Promise.resolve();
  }

  recordMfaFailure(_tx: unknown, id: string): Promise<number> {
    const failures = (this.sessions.get(id)?.mfaFailures ?? 0) + 1;
    this.patch(id, { mfaFailures: failures });
    return Promise.resolve(failures);
  }

  revoke(_tx: unknown, id: string, at: Date): Promise<void> {
    const session = this.sessions.get(id);
    if (session?.revokedAt === null) this.patch(id, { revokedAt: at });
    return Promise.resolve();
  }

  revokeAllFor(_tx: unknown, memberId: string, at: Date, exceptId: string | null): Promise<number> {
    let count = 0;
    for (const session of this.sessions.values()) {
      if (session.memberId !== memberId || session.id === exceptId) continue;
      if (session.revokedAt !== null) continue;
      this.patch(session.id, { revokedAt: at });
      count += 1;
    }
    return Promise.resolve(count);
  }

  deleteEnded(_tx: unknown, cutoffs: StaffSessionPurgeCutoffs): Promise<number> {
    let count = 0;
    for (const session of [...this.sessions.values()]) {
      const ended =
        session.absoluteExpiresAt < cutoffs.endedBefore ||
        (session.revokedAt !== null && session.revokedAt < cutoffs.endedBefore) ||
        session.lastActivityAt < cutoffs.lastActivityBefore;
      if (!ended) continue;
      this.sessions.delete(session.id);
      count += 1;
    }
    return Promise.resolve(count);
  }

  get(id: string): StaffSessionRecord | undefined {
    const session = this.sessions.get(id);
    return session ? { ...session } : undefined;
  }

  lastActivityOf(_tx: unknown, memberIds: readonly string[]): Promise<Map<string, Date>> {
    const latest = new Map<string, Date>();
    for (const session of this.sessions.values()) {
      const current = latest.get(session.memberId);
      if (memberIds.includes(session.memberId) && (!current || session.lastActivityAt > current)) {
        latest.set(session.memberId, session.lastActivityAt);
      }
    }
    return Promise.resolve(latest);
  }

  private patch(id: string, changes: Partial<StaffSessionRecord>): void {
    const session = this.sessions.get(id);
    if (session) this.sessions.set(id, { ...session, ...changes });
  }
}
