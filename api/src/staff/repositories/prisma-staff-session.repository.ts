import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  StaffSessionMfaState,
  StaffSessionPurgeCutoffs,
  StaffSessionRecord,
  StaffSessionRepository,
  StaffSessionWithMember,
} from '../interfaces/staff-session.repository';

@Injectable()
export class PrismaStaffSessionRepository implements StaffSessionRepository {
  async insert(tx: Tx, session: StaffSessionRecord): Promise<void> {
    await tx.staffSession.create({ data: session });
  }

  async findByTokenHash(tx: Tx, tokenHash: string): Promise<StaffSessionWithMember | null> {
    const row = await tx.staffSession.findUnique({
      where: { tokenHash },
      include: { member: true },
    });
    if (!row) return null;
    const { member, ...session } = row;
    return { session, member };
  }

  async updateActivity(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.staffSession.updateMany({
      where: { id, lastActivityAt: { lt: at } },
      data: { lastActivityAt: at },
    });
  }

  async replaceTokens(tx: Tx, id: string, tokenHash: string, csrfTokenHash: string): Promise<void> {
    await tx.staffSession.update({ where: { id }, data: { tokenHash, csrfTokenHash } });
  }

  async setMfaState(tx: Tx, id: string, state: StaffSessionMfaState): Promise<void> {
    await tx.staffSession.update({ where: { id }, data: state });
  }

  async recordMfaFailure(tx: Tx, id: string): Promise<number> {
    const row = await tx.staffSession.update({
      where: { id },
      data: { mfaFailures: { increment: 1 } },
      select: { mfaFailures: true },
    });
    return row.mfaFailures;
  }

  async revoke(tx: Tx, id: string, at: Date): Promise<void> {
    await tx.staffSession.updateMany({ where: { id, revokedAt: null }, data: { revokedAt: at } });
  }

  async revokeAllFor(tx: Tx, memberId: string, at: Date, exceptId: string | null): Promise<number> {
    const result = await tx.staffSession.updateMany({
      where: { memberId, revokedAt: null, ...(exceptId === null ? {} : { id: { not: exceptId } }) },
      data: { revokedAt: at },
    });
    return result.count;
  }

  async lastActivityOf(tx: Tx, memberIds: readonly string[]): Promise<Map<string, Date>> {
    if (memberIds.length === 0) return new Map();
    const rows = await tx.staffSession.groupBy({
      by: ['memberId'],
      where: { memberId: { in: [...memberIds] } },
      _max: { lastActivityAt: true },
    });
    return new Map(
      rows.flatMap((row) =>
        row._max.lastActivityAt ? [[row.memberId, row._max.lastActivityAt] as const] : [],
      ),
    );
  }

  async deleteEnded(tx: Tx, cutoffs: StaffSessionPurgeCutoffs): Promise<number> {
    const result = await tx.staffSession.deleteMany({
      where: {
        OR: [
          { absoluteExpiresAt: { lt: cutoffs.endedBefore } },
          { revokedAt: { lt: cutoffs.endedBefore } },
          { lastActivityAt: { lt: cutoffs.lastActivityBefore } },
        ],
      },
    });
    return result.count;
  }
}
