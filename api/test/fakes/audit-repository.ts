import type {
  AuditCursor,
  AuditEvent,
  AuditFilter,
  AuditRepository,
} from '../../src/audit/interfaces/audit.repository';

function matches(event: AuditEvent, filter: AuditFilter): boolean {
  return (
    (filter.actorId === undefined || event.actorId === filter.actorId) &&
    (filter.action === undefined || event.action === filter.action) &&
    (filter.actions === undefined || filter.actions.includes(event.action)) &&
    (filter.actionPrefixes === undefined ||
      filter.actionPrefixes.some((prefix) => event.action.startsWith(prefix))) &&
    (filter.targetType === undefined || event.targetType === filter.targetType) &&
    (filter.targetId === undefined || event.targetId === filter.targetId) &&
    (filter.from === undefined || event.at >= filter.from) &&
    (filter.to === undefined || event.at <= filter.to)
  );
}

function newestFirst(a: AuditEvent, b: AuditEvent): number {
  const byTime = b.at.getTime() - a.at.getTime();
  if (byTime !== 0) return byTime;
  return a.id < b.id ? 1 : -1;
}

function before(event: AuditEvent, cursor: AuditCursor | null): boolean {
  if (cursor === null) return true;
  const time = event.at.getTime();
  const cursorTime = cursor.at.getTime();
  return time < cursorTime || (time === cursorTime && event.id < cursor.id);
}

export class FakeAuditRepository implements AuditRepository {
  readonly events: AuditEvent[] = [];

  insert(_tx: unknown, event: AuditEvent): Promise<void> {
    this.events.push({ ...event });
    return Promise.resolve();
  }

  list(
    _tx: unknown,
    filter: AuditFilter,
    after: AuditCursor | null,
    limit: number,
  ): Promise<AuditEvent[]> {
    return Promise.resolve(
      this.events
        .filter((event) => matches(event, filter) && before(event, after))
        .sort(newestFirst)
        .slice(0, limit)
        .map((event) => ({ ...event })),
    );
  }

  count(_tx: unknown, filter: AuditFilter): Promise<number> {
    return Promise.resolve(this.events.filter((event) => matches(event, filter)).length);
  }

  deleteBefore(_tx: unknown, cutoff: Date): Promise<number> {
    const kept = this.events.filter((event) => event.at.getTime() >= cutoff.getTime());
    const removed = this.events.length - kept.length;
    this.events.splice(0, this.events.length, ...kept);
    return Promise.resolve(removed);
  }

  actions(): string[] {
    return this.events.map((event) => event.action);
  }
}
