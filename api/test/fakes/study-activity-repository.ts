import { newId } from '../../src/common/ids';
import type {
  StudyActivityRecord,
  StudyActivityRepository,
} from '../../src/progress/interfaces/study-activity.repository';

export class FakeStudyActivityRepository implements StudyActivityRepository {
  readonly activities: StudyActivityRecord[] = [];

  create(_tx: unknown, activity: StudyActivityRecord): Promise<void> {
    this.activities.push({ ...activity });
    return Promise.resolve();
  }

  countsByDay(_tx: unknown, userId: string): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    for (const activity of this.activities.filter((candidate) => candidate.userId === userId)) {
      counts.set(activity.day, (counts.get(activity.day) ?? 0) + 1);
    }
    return Promise.resolve(counts);
  }

  countsByDayFor(
    _tx: unknown,
    userIds: readonly string[],
  ): Promise<Map<string, Map<string, number>>> {
    const result = new Map<string, Map<string, number>>();
    for (const activity of this.activities.filter((candidate) =>
      userIds.includes(candidate.userId),
    )) {
      const days = result.get(activity.userId) ?? new Map<string, number>();
      days.set(activity.day, (days.get(activity.day) ?? 0) + 1);
      result.set(activity.userId, days);
    }
    return Promise.resolve(result);
  }

  recentTimers(_tx: unknown, userId: string, limit: number): Promise<StudyActivityRecord[]> {
    const timers = this.activities
      .filter((activity) => activity.userId === userId && activity.kind === 'timer')
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
    return Promise.resolve(timers.slice(0, limit));
  }

  countActiveUsers(_tx: unknown, from: Date, to: Date): Promise<number> {
    const active = this.activities.filter(
      (activity) =>
        activity.occurredAt.getTime() >= from.getTime() &&
        activity.occurredAt.getTime() <= to.getTime(),
    );
    return Promise.resolve(new Set(active.map((activity) => activity.userId)).size);
  }

  addDays(userId: string, days: string[]): void {
    for (const day of days) {
      this.activities.push({
        id: newId(),
        userId,
        kind: 'task',
        day,
        activeSeconds: null,
        occurredAt: new Date(`${day}T15:00:00Z`),
      });
    }
  }
}
