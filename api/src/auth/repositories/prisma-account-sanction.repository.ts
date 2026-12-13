import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  AccountFacts,
  AccountSanctionRepository,
  SanctionRecord,
} from '../interfaces/account-sanction.repository';

@Injectable()
export class PrismaAccountSanctionRepository implements AccountSanctionRepository {
  findFacts(tx: Tx, userId: string): Promise<AccountFacts | null> {
    return tx.user.findUnique({
      where: { id: userId },
      select: { closedAt: true, adminVersion: true, passwordChangedAt: true },
    });
  }

  async insert(tx: Tx, record: SanctionRecord): Promise<void> {
    await tx.accountSanction.create({ data: record });
  }

  find(tx: Tx, id: string): Promise<SanctionRecord | null> {
    return tx.accountSanction.findUnique({ where: { id } });
  }

  listForUser(tx: Tx, userId: string): Promise<SanctionRecord[]> {
    return tx.accountSanction.findMany({
      where: { userId },
      orderBy: [{ startsAt: 'desc' }, { id: 'desc' }],
    });
  }

  async lift(tx: Tx, ids: readonly string[], at: Date, liftedBy: string): Promise<number> {
    const { count } = await tx.accountSanction.updateMany({
      where: { id: { in: [...ids] }, liftedAt: null },
      data: { liftedAt: at, liftedBy },
    });
    return count;
  }

  async bumpVersion(tx: Tx, userId: string, expected: number | null): Promise<number | null> {
    const { count } = await tx.user.updateMany({
      where: { id: userId, ...(expected === null ? {} : { adminVersion: expected }) },
      data: { adminVersion: { increment: 1 } },
    });
    if (count === 0) return null;
    const row = await tx.user.findUniqueOrThrow({
      where: { id: userId },
      select: { adminVersion: true },
    });
    return row.adminVersion;
  }
}
