import type {
  NotificationRepository,
  NotificationRow,
} from '../../src/notifications/interfaces/notification.repository';

export class FakeNotificationRepository implements NotificationRepository {
  readonly rows: NotificationRow[] = [];
  readonly calls: string[] = [];

  insertIfAbsent(
    _tx: unknown,
    row: Omit<NotificationRow, 'readAt' | 'pushedAt'>,
  ): Promise<boolean> {
    this.calls.push('insertIfAbsent');
    const exists = this.rows.some(
      (candidate) => candidate.userId === row.userId && candidate.dedupeKey === row.dedupeKey,
    );
    if (!exists) this.rows.push({ ...row, readAt: null, pushedAt: null });
    return Promise.resolve(!exists);
  }

  markPushed(_tx: unknown, id: string, at: Date): Promise<void> {
    this.calls.push('markPushed');
    const row = this.rows.find((candidate) => candidate.id === id);
    if (row) row.pushedAt = at;
    return Promise.resolve();
  }

  countPushedBetween(_tx: unknown, userId: string, start: Date, end: Date): Promise<number> {
    this.calls.push('countPushedBetween');
    return Promise.resolve(
      this.rows.filter(
        (row) =>
          row.userId === userId &&
          row.pushedAt !== null &&
          row.pushedAt >= start &&
          row.pushedAt.getTime() < end.getTime(),
      ).length,
    );
  }

  lockPushQuota(): Promise<void> {
    this.calls.push('lockPushQuota');
    return Promise.resolve();
  }

  list(_tx: unknown, userId: string, limit: number): Promise<NotificationRow[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.userId === userId)
        .sort((a, b) => b.createdAt.getTime() - a.createdAt.getTime())
        .slice(0, limit)
        .map((row) => ({ ...row })),
    );
  }

  markRead(_tx: unknown, userId: string, id: string, at: Date): Promise<boolean> {
    const row = this.rows.find((candidate) => candidate.id === id && candidate.userId === userId);
    if (!row) return Promise.resolve(false);
    row.readAt ??= at;
    return Promise.resolve(true);
  }

  countUnread(_tx: unknown, userId: string): Promise<number> {
    return Promise.resolve(
      this.rows.filter((row) => row.userId === userId && row.readAt === null).length,
    );
  }

  deleteByActor(_tx: unknown, actorId: string): Promise<void> {
    for (let index = this.rows.length - 1; index >= 0; index -= 1) {
      if (this.rows[index]?.actorId === actorId) this.rows.splice(index, 1);
    }
    return Promise.resolve();
  }
}
