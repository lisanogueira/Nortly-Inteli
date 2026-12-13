import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  NewStaffMember,
  StaffMemberChange,
  StaffMemberRecord,
  StaffMemberRepository,
} from '../interfaces/staff-member.repository';

@Injectable()
export class PrismaStaffMemberRepository implements StaffMemberRepository {
  insert(tx: Tx, member: NewStaffMember): Promise<StaffMemberRecord> {
    return tx.staffMember.create({ data: { ...member, status: 'active' } });
  }

  findById(tx: Tx, id: string): Promise<StaffMemberRecord | null> {
    return tx.staffMember.findUnique({ where: { id } });
  }

  findByIds(tx: Tx, ids: readonly string[]): Promise<StaffMemberRecord[]> {
    if (ids.length === 0) return Promise.resolve([]);
    return tx.staffMember.findMany({ where: { id: { in: [...ids] } } });
  }

  findByEmail(tx: Tx, email: string): Promise<StaffMemberRecord | null> {
    return tx.staffMember.findUnique({ where: { email } });
  }

  findByGoogleSubject(tx: Tx, subject: string): Promise<StaffMemberRecord | null> {
    return tx.staffMember.findUnique({ where: { googleSubject: subject } });
  }

  async bindGoogleSubject(tx: Tx, id: string, subject: string): Promise<boolean> {
    const result = await tx.staffMember.updateMany({
      where: { id, googleSubject: null },
      data: { googleSubject: subject },
    });
    return result.count === 1;
  }

  list(tx: Tx): Promise<StaffMemberRecord[]> {
    return tx.staffMember.findMany({ orderBy: [{ createdAt: 'asc' }, { id: 'asc' }] });
  }

  lockFounders(tx: Tx): Promise<void> {
    return lockFor(tx, 'staff-founders');
  }

  countActiveFounders(tx: Tx): Promise<number> {
    return tx.staffMember.count({ where: { role: 'founder', status: 'active' } });
  }

  async changeIfVersion(tx: Tx, change: StaffMemberChange): Promise<boolean> {
    const result = await tx.staffMember.updateMany({
      where: { id: change.id, version: change.expectedVersion, status: 'active' },
      data: {
        ...(change.role === undefined ? {} : { role: change.role }),
        ...(change.revokedAt === undefined
          ? {}
          : { status: 'revoked', revokedAt: change.revokedAt }),
        version: { increment: 1 },
      },
    });
    return result.count === 1;
  }
}
