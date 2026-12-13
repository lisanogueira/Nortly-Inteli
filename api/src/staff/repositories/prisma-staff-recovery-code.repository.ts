import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  NewStaffRecoveryCode,
  StaffRecoveryCodeRepository,
} from '../interfaces/staff-recovery-code.repository';

@Injectable()
export class PrismaStaffRecoveryCodeRepository implements StaffRecoveryCodeRepository {
  async replaceAll(tx: Tx, memberId: string, codes: NewStaffRecoveryCode[]): Promise<void> {
    await tx.staffRecoveryCode.deleteMany({ where: { memberId } });
    await tx.staffRecoveryCode.createMany({
      data: codes.map((code) => ({ ...code, memberId })),
    });
  }

  async consume(tx: Tx, memberId: string, codeHash: string, at: Date): Promise<boolean> {
    const result = await tx.staffRecoveryCode.updateMany({
      where: { memberId, codeHash, usedAt: null },
      data: { usedAt: at },
    });
    return result.count === 1;
  }

  async deleteAll(tx: Tx, memberId: string): Promise<void> {
    await tx.staffRecoveryCode.deleteMany({ where: { memberId } });
  }
}
