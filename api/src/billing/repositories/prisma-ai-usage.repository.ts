import { Injectable } from '@nestjs/common';
import { lockFor } from '../../database/advisory-lock';
import type { Tx } from '../../database/tx';
import type { AiTool, AiUsageInput, AiUsageRepository } from '../interfaces/ai-usage.repository';

@Injectable()
export class PrismaAiUsageRepository implements AiUsageRepository {
  async record(tx: Tx, usage: AiUsageInput): Promise<void> {
    await tx.aiUsage.create({ data: usage });
  }

  async countBetween(
    tx: Tx,
    userId: string,
    start: Date,
    end: Date,
  ): Promise<Record<AiTool, number>> {
    const groups = await tx.aiUsage.groupBy({
      by: ['tool'],
      where: { userId, occurredAt: { gte: start, lt: end } },
      _count: { _all: true },
    });
    const counts: Record<AiTool, number> = { resume: 0, interview: 0 };
    for (const group of groups) counts[group.tool] = group._count._all;
    return counts;
  }

  async usedTools(tx: Tx, userId: string): Promise<Record<AiTool, boolean>> {
    const groups = await tx.aiUsage.groupBy({ by: ['tool'], where: { userId } });
    const used: Record<AiTool, boolean> = { resume: false, interview: false };
    for (const group of groups) used[group.tool] = true;
    return used;
  }

  lockQuota(tx: Tx, userId: string): Promise<void> {
    return lockFor(tx, `ai-quota:${userId}`);
  }
}
