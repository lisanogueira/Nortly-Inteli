import type {
  XpEventRecord,
  XpEventRepository,
  XpRange,
} from '../../src/progress/interfaces/xp-event.repository';

export class FakeXpEventRepository implements XpEventRepository {
  readonly events: XpEventRecord[] = [];

  insertIfAbsent(_tx: unknown, event: XpEventRecord): Promise<boolean> {
    const exists = this.events.some(
      (candidate) =>
        candidate.userId === event.userId &&
        candidate.kind === event.kind &&
        candidate.sourceId === event.sourceId,
    );
    if (!exists) this.events.push({ ...event });
    return Promise.resolve(!exists);
  }

  sumsFor(_tx: unknown, userIds: readonly string[], range?: XpRange): Promise<Map<string, number>> {
    const sums = new Map<string, number>();
    for (const event of this.events) {
      if (!userIds.includes(event.userId)) continue;
      if (range && !(event.occurredAt >= range.start && event.occurredAt < range.end)) continue;
      sums.set(event.userId, (sums.get(event.userId) ?? 0) + event.xp);
    }
    return Promise.resolve(sums);
  }

  recent(_tx: unknown, userId: string, limit: number): Promise<XpEventRecord[]> {
    const own = this.events
      .filter((event) => event.userId === userId)
      .sort((a, b) => b.occurredAt.getTime() - a.occurredAt.getTime());
    return Promise.resolve(own.slice(0, limit));
  }

  hasKind(_tx: unknown, userId: string, kind: XpEventRecord['kind']): Promise<boolean> {
    return Promise.resolve(
      this.events.some((event) => event.userId === userId && event.kind === kind),
    );
  }

  bonusDays(_tx: unknown, userId: string): Promise<string[]> {
    return Promise.resolve(
      this.events
        .filter((event) => event.userId === userId && event.kind === 'bonus')
        .map((event) => event.sourceId),
    );
  }
}
