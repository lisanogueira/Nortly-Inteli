import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  TaskAttemptFact,
  TaskAttemptRecord,
  TaskAttemptRepository,
} from '../interfaces/task-attempt.repository';

@Injectable()
export class PrismaTaskAttemptRepository implements TaskAttemptRepository {
  async create(tx: Tx, attempt: TaskAttemptRecord): Promise<void> {
    await tx.taskAttempt.create({ data: attempt });
  }

  async listByUser(tx: Tx, userId: string): Promise<TaskAttemptFact[]> {
    const rows = await tx.taskAttempt.findMany({
      where: { userId },
      orderBy: [{ attemptedAt: 'asc' }, { id: 'asc' }],
      include: { task: { select: { lineageId: true } } },
    });
    return rows.map(({ task, ...attempt }) => ({ ...attempt, lineageId: task.lineageId }));
  }
}
