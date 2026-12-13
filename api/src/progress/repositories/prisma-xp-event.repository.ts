import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  XpEventKind,
  XpEventRecord,
  XpEventRepository,
  XpRange,
} from '../interfaces/xp-event.repository';

@Injectable()
export class PrismaXpEventRepository implements XpEventRepository {
  async insertIfAbsent(tx: Tx, event: XpEventRecord): Promise<boolean> {
    const { count } = await tx.xpEvent.createMany({ data: [event], skipDuplicates: true });
    return count === 1;
  }

  async sumsFor(tx: Tx, userIds: readonly string[], range?: XpRange): Promise<Map<string, number>> {
    const rows = await tx.xpEvent.groupBy({
      by: ['userId'],
      where: {
        userId: { in: [...userIds] },
        ...(range ? { occurredAt: { gte: range.start, lt: range.end } } : {}),
      },
      _sum: { xp: true },
    });
    return new Map(rows.map((row) => [row.userId, row._sum.xp ?? 0]));
  }

  recent(tx: Tx, userId: string, limit: number): Promise<XpEventRecord[]> {
    return tx.xpEvent.findMany({
      where: { userId },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
  }

  async hasKind(tx: Tx, userId: string, kind: XpEventKind): Promise<boolean> {
    return (await tx.xpEvent.count({ where: { userId, kind }, take: 1 })) > 0;
  }

  async bonusDays(tx: Tx, userId: string): Promise<string[]> {
    const rows = await tx.xpEvent.findMany({
      where: { userId, kind: 'bonus' },
      select: { sourceId: true },
    });
    return rows.map((row) => row.sourceId);
  }
}
