import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  WeekWindow,
  WeeklyXpRepository,
  WeeklyXpRow,
} from '../interfaces/weekly-xp.repository';

@Injectable()
export class PrismaWeeklyXpRepository implements WeeklyXpRepository {
  async totals(tx: Tx, range: WeekWindow): Promise<WeeklyXpRow[]> {
    const sums = await tx.xpEvent.groupBy({
      by: ['userId'],
      where: { occurredAt: { gte: range.start, lt: range.end } },
      _sum: { xp: true },
      having: { xp: { _sum: { gt: 0 } } },
    });
    const users = await tx.user.findMany({
      where: { id: { in: sums.map((sum) => sum.userId) }, role: 'user', closedAt: null },
      select: { id: true, name: true, profile: { select: { showRanking: true } } },
    });
    const byId = new Map(users.map((user) => [user.id, user]));
    return sums.flatMap((sum) => {
      const user = byId.get(sum.userId);
      if (!user) return [];
      return [
        {
          userId: sum.userId,
          nickname: user.name,
          xp: sum._sum.xp ?? 0,
          listed: user.profile?.showRanking ?? false,
        },
      ];
    });
  }
}
