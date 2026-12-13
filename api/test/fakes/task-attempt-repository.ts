import type {
  TaskAttemptFact,
  TaskAttemptRecord,
  TaskAttemptRepository,
} from '../../src/trail/interfaces/task-attempt.repository';

export class FakeTaskAttemptRepository implements TaskAttemptRepository {
  readonly attempts: TaskAttemptRecord[] = [];
  readonly lineages = new Map<string, string>();

  create(_tx: unknown, attempt: TaskAttemptRecord): Promise<void> {
    this.attempts.push({ ...attempt });
    return Promise.resolve();
  }

  listByUser(_tx: unknown, userId: string): Promise<TaskAttemptFact[]> {
    return Promise.resolve(
      this.attempts
        .filter((attempt) => attempt.userId === userId)
        .sort((a, b) => a.attemptedAt.getTime() - b.attemptedAt.getTime())
        .map((attempt) => ({
          ...attempt,
          lineageId: this.lineages.get(attempt.taskId) ?? attempt.taskId,
        })),
    );
  }

  pass(userId: string, taskId: string, correctCount = 3, at = new Date()): void {
    this.attempts.push({
      id: `${userId}-${taskId}-${this.attempts.length}`,
      userId,
      taskId,
      correctCount,
      total: 3,
      passed: correctCount >= 2,
      attemptedAt: at,
    });
  }
}
