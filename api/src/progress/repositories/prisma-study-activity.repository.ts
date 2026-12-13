import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  StudyActivityRecord,
  StudyActivityRepository,
} from '../interfaces/study-activity.repository';

const dayLength = 10;

function toDay(value: Date): string {
  return value.toISOString().slice(0, dayLength);
}

@Injectable()
export class PrismaStudyActivityRepository implements StudyActivityRepository {
  async create(tx: Tx, activity: StudyActivityRecord): Promise<void> {
    await tx.studyActivity.create({
      data: { ...activity, day: new Date(`${activity.day}T00:00:00.000Z`) },
    });
  }

  async countsByDay(tx: Tx, userId: string): Promise<Map<string, number>> {
    const counts = await this.countsByDayFor(tx, [userId]);
    return counts.get(userId) ?? new Map();
  }

  async countsByDayFor(
    tx: Tx,
    userIds: readonly string[],
  ): Promise<Map<string, Map<string, number>>> {
    const rows = await tx.studyActivity.groupBy({
      by: ['userId', 'day'],
      where: { userId: { in: [...userIds] } },
      _count: { _all: true },
    });
    const result = new Map<string, Map<string, number>>();
    for (const row of rows) {
      const days = result.get(row.userId) ?? new Map<string, number>();
      days.set(toDay(row.day), row._count._all);
      result.set(row.userId, days);
    }
    return result;
  }

  async recentTimers(tx: Tx, userId: string, limit: number): Promise<StudyActivityRecord[]> {
    const rows = await tx.studyActivity.findMany({
      where: { userId, kind: 'timer' },
      orderBy: [{ occurredAt: 'desc' }, { id: 'desc' }],
      take: limit,
    });
    return rows.map((row) => ({ ...row, day: toDay(row.day) }));
  }

  async countActiveUsers(tx: Tx, from: Date, to: Date): Promise<number> {
    const rows = await tx.studyActivity.groupBy({
      by: ['userId'],
      where: { occurredAt: { gte: from, lte: to } },
    });
    return rows.length;
  }
}
