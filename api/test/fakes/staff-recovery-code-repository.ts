import type {
  NewStaffRecoveryCode,
  StaffRecoveryCodeRepository,
} from '../../src/staff/interfaces/staff-recovery-code.repository';

export interface FakeRecoveryCodeRow {
  id: string;
  memberId: string;
  codeHash: string;
  usedAt: Date | null;
}

export class FakeStaffRecoveryCodeRepository implements StaffRecoveryCodeRepository {
  readonly codes = new Map<string, FakeRecoveryCodeRow>();

  replaceAll(tx: unknown, memberId: string, codes: NewStaffRecoveryCode[]): Promise<void> {
    void this.deleteAll(tx, memberId);
    for (const code of codes) this.codes.set(code.id, { ...code, memberId, usedAt: null });
    return Promise.resolve();
  }

  consume(_tx: unknown, memberId: string, codeHash: string, at: Date): Promise<boolean> {
    const row = [...this.codes.values()].find(
      (code) => code.memberId === memberId && code.codeHash === codeHash && code.usedAt === null,
    );
    if (row) this.codes.set(row.id, { ...row, usedAt: at });
    return Promise.resolve(row !== undefined);
  }

  deleteAll(_tx: unknown, memberId: string): Promise<void> {
    for (const [id, code] of this.codes) if (code.memberId === memberId) this.codes.delete(id);
    return Promise.resolve();
  }

  forMember(memberId: string): FakeRecoveryCodeRow[] {
    return [...this.codes.values()].filter((code) => code.memberId === memberId);
  }
}
