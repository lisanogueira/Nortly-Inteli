import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type {
  NewStaffInvite,
  StaffInviteRecord,
  StaffInviteRepository,
  StaffInviteRotation,
} from '../interfaces/staff-invite.repository';

@Injectable()
export class PrismaStaffInviteRepository implements StaffInviteRepository {
  lockEmail(tx: Tx, email: string): Promise<void> {
    return lockFor(tx, `staff-invite:${email}`);
  }

  insert(tx: Tx, invite: NewStaffInvite): Promise<StaffInviteRecord> {
    return tx.staffInvite.create({ data: invite });
  }

  findById(tx: Tx, id: string): Promise<StaffInviteRecord | null> {
    return tx.staffInvite.findUnique({ where: { id } });
  }

  findByTokenHash(tx: Tx, tokenHash: string): Promise<StaffInviteRecord | null> {
    return tx.staffInvite.findUnique({ where: { tokenHash } });
  }

  findOpenByEmail(tx: Tx, email: string, at: Date): Promise<StaffInviteRecord | null> {
    return tx.staffInvite.findFirst({
      where: { email, acceptedAt: null, revokedAt: null, expiresAt: { gt: at } },
    });
  }

  list(tx: Tx): Promise<StaffInviteRecord[]> {
    return tx.staffInvite.findMany({ orderBy: [{ createdAt: 'desc' }, { id: 'desc' }] });
  }

  async rotate(tx: Tx, id: string, rotation: StaffInviteRotation): Promise<boolean> {
    const result = await tx.staffInvite.updateMany({
      where: { id, acceptedAt: null, revokedAt: null },
      data: rotation,
    });
    return result.count === 1;
  }

  async revoke(tx: Tx, id: string, at: Date): Promise<boolean> {
    const result = await tx.staffInvite.updateMany({
      where: { id, acceptedAt: null, revokedAt: null },
      data: { revokedAt: at },
    });
    return result.count === 1;
  }

  async markAccepted(tx: Tx, id: string, at: Date): Promise<boolean> {
    const result = await tx.staffInvite.updateMany({
      where: { id, acceptedAt: null, revokedAt: null, expiresAt: { gt: at } },
      data: { acceptedAt: at },
    });
    return result.count === 1;
  }
}
