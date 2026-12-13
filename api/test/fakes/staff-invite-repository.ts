import type {
  NewStaffInvite,
  StaffInviteRecord,
  StaffInviteRepository,
  StaffInviteRotation,
} from '../../src/staff/interfaces/staff-invite.repository';

export class FakeStaffInviteRepository implements StaffInviteRepository {
  readonly invites = new Map<string, StaffInviteRecord>();

  lockEmail(): Promise<void> {
    return Promise.resolve();
  }

  insert(_tx: unknown, invite: NewStaffInvite): Promise<StaffInviteRecord> {
    const record: StaffInviteRecord = { ...invite, acceptedAt: null, revokedAt: null };
    this.invites.set(record.id, record);
    return Promise.resolve({ ...record });
  }

  findById(_tx: unknown, id: string): Promise<StaffInviteRecord | null> {
    const invite = this.invites.get(id);
    return Promise.resolve(invite ? { ...invite } : null);
  }

  findByTokenHash(_tx: unknown, tokenHash: string): Promise<StaffInviteRecord | null> {
    const invite = [...this.invites.values()].find((row) => row.tokenHash === tokenHash);
    return Promise.resolve(invite ? { ...invite } : null);
  }

  findOpenByEmail(_tx: unknown, email: string, at: Date): Promise<StaffInviteRecord | null> {
    const invite = [...this.invites.values()].find(
      (row) =>
        row.email === email &&
        row.acceptedAt === null &&
        row.revokedAt === null &&
        row.expiresAt.getTime() > at.getTime(),
    );
    return Promise.resolve(invite ? { ...invite } : null);
  }

  list(): Promise<StaffInviteRecord[]> {
    const sorted = [...this.invites.values()].sort(
      (a, b) => b.createdAt.getTime() - a.createdAt.getTime() || (a.id < b.id ? 1 : -1),
    );
    return Promise.resolve(sorted.map((row) => ({ ...row })));
  }

  rotate(_tx: unknown, id: string, rotation: StaffInviteRotation): Promise<boolean> {
    const invite = this.invites.get(id);
    if (!invite || invite.acceptedAt || invite.revokedAt) return Promise.resolve(false);
    this.invites.set(id, { ...invite, ...rotation });
    return Promise.resolve(true);
  }

  revoke(_tx: unknown, id: string, at: Date): Promise<boolean> {
    const invite = this.invites.get(id);
    if (!invite || invite.acceptedAt || invite.revokedAt) return Promise.resolve(false);
    this.invites.set(id, { ...invite, revokedAt: at });
    return Promise.resolve(true);
  }

  markAccepted(_tx: unknown, id: string, at: Date): Promise<boolean> {
    const invite = this.invites.get(id);
    const open = invite && !invite.acceptedAt && !invite.revokedAt;
    if (!invite || !open || invite.expiresAt.getTime() <= at.getTime())
      return Promise.resolve(false);
    this.invites.set(id, { ...invite, acceptedAt: at });
    return Promise.resolve(true);
  }
}
