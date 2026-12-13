import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { BlockRepository } from '../interfaces/block.repository';

@Injectable()
export class PrismaBlockRepository implements BlockRepository {
  async insertIfAbsent(tx: Tx, blockerId: string, blockedId: string, at: Date): Promise<void> {
    await tx.block.createMany({
      data: [{ blockerId, blockedId, createdAt: at }],
      skipDuplicates: true,
    });
  }

  async blockedBy(tx: Tx, blockerId: string): Promise<string[]> {
    const rows = await tx.block.findMany({
      where: { blockerId, blocked: { closedAt: null } },
      orderBy: { createdAt: 'asc' },
      select: { blockedId: true },
    });
    return rows.map((row) => row.blockedId);
  }

  async remove(tx: Tx, blockerId: string, blockedId: string): Promise<boolean> {
    const result = await tx.block.deleteMany({ where: { blockerId, blockedId } });
    return result.count > 0;
  }

  async deleteInvolving(tx: Tx, userId: string): Promise<void> {
    await tx.block.deleteMany({ where: { OR: [{ blockerId: userId }, { blockedId: userId }] } });
  }
}
