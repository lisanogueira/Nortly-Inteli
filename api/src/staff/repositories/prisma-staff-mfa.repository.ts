import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  ActivateStaffMfa,
  StaffMfaRecord,
  StaffMfaRepository,
} from '../interfaces/staff-mfa.repository';

@Injectable()
export class PrismaStaffMfaRepository implements StaffMfaRepository {
  findByMember(tx: Tx, memberId: string): Promise<StaffMfaRecord | null> {
    return tx.staffMfa.findUnique({ where: { memberId } });
  }

  async savePending(tx: Tx, memberId: string, pendingSecret: string): Promise<void> {
    await tx.staffMfa.upsert({
      where: { memberId },
      create: { memberId, pendingSecret },
      update: { pendingSecret },
    });
  }

  async activatePending(tx: Tx, activation: ActivateStaffMfa): Promise<boolean> {
    const result = await tx.staffMfa.updateMany({
      where: {
        memberId: activation.memberId,
        pendingSecret: activation.pendingSecret,
        enrolledAt: null,
      },
      data: {
        secret: activation.pendingSecret,
        pendingSecret: null,
        enrolledAt: activation.enrolledAt,
        lastUsedStep: activation.step,
      },
    });
    return result.count === 1;
  }

  async claimStep(tx: Tx, memberId: string, step: number): Promise<boolean> {
    const result = await tx.staffMfa.updateMany({
      where: {
        memberId,
        enrolledAt: { not: null },
        OR: [{ lastUsedStep: null }, { lastUsedStep: { lt: step } }],
      },
      data: { lastUsedStep: step },
    });
    return result.count === 1;
  }

  async clear(tx: Tx, memberId: string): Promise<void> {
    await tx.staffMfa.updateMany({
      where: { memberId },
      data: { secret: null, pendingSecret: null, enrolledAt: null, lastUsedStep: null },
    });
  }
}
