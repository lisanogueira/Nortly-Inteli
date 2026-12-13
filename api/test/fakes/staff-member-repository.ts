import type {
  NewStaffMember,
  StaffMemberChange,
  StaffMemberRecord,
  StaffMemberRepository,
} from '../../src/staff/interfaces/staff-member.repository';

export class FakeStaffMemberRepository implements StaffMemberRepository {
  readonly members = new Map<string, StaffMemberRecord>();

  insert(_tx: unknown, member: NewStaffMember): Promise<StaffMemberRecord> {
    const record: StaffMemberRecord = {
      ...member,
      status: 'active',
      googleSubject: null,
      revokedAt: null,
      version: 1,
    };
    this.members.set(record.id, record);
    return Promise.resolve({ ...record });
  }

  findById(_tx: unknown, id: string): Promise<StaffMemberRecord | null> {
    const member = this.members.get(id);
    return Promise.resolve(member ? { ...member } : null);
  }

  findByIds(_tx: unknown, ids: readonly string[]): Promise<StaffMemberRecord[]> {
    return Promise.resolve(
      ids.flatMap((id) => {
        const member = this.members.get(id);
        return member ? [{ ...member }] : [];
      }),
    );
  }

  findByEmail(_tx: unknown, email: string): Promise<StaffMemberRecord | null> {
    const member = [...this.members.values()].find((row) => row.email === email);
    return Promise.resolve(member ? { ...member } : null);
  }

  findByGoogleSubject(_tx: unknown, subject: string): Promise<StaffMemberRecord | null> {
    const member = [...this.members.values()].find((row) => row.googleSubject === subject);
    return Promise.resolve(member ? { ...member } : null);
  }

  bindGoogleSubject(_tx: unknown, id: string, subject: string): Promise<boolean> {
    const member = this.members.get(id);
    if (member?.googleSubject !== null) return Promise.resolve(false);
    this.members.set(id, { ...member, googleSubject: subject });
    return Promise.resolve(true);
  }

  list(): Promise<StaffMemberRecord[]> {
    const sorted = [...this.members.values()].sort(
      (a, b) => a.createdAt.getTime() - b.createdAt.getTime() || (a.id < b.id ? -1 : 1),
    );
    return Promise.resolve(sorted.map((member) => ({ ...member })));
  }

  lockFounders(): Promise<void> {
    return Promise.resolve();
  }

  countActiveFounders(): Promise<number> {
    const founders = [...this.members.values()].filter(
      (member) => member.role === 'founder' && member.status === 'active',
    );
    return Promise.resolve(founders.length);
  }

  changeIfVersion(_tx: unknown, change: StaffMemberChange): Promise<boolean> {
    const member = this.members.get(change.id);
    if (member?.status !== 'active' || member.version !== change.expectedVersion) {
      return Promise.resolve(false);
    }
    this.members.set(change.id, {
      ...member,
      ...(change.role === undefined ? {} : { role: change.role }),
      ...(change.revokedAt === undefined
        ? {}
        : { status: 'revoked' as const, revokedAt: change.revokedAt }),
      version: member.version + 1,
    });
    return Promise.resolve(true);
  }

  revoke(id: string, at: Date): void {
    const member = this.members.get(id);
    if (member) this.members.set(id, { ...member, status: 'revoked', revokedAt: at });
  }
}
