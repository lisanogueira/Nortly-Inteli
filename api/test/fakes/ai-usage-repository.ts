import type {
  AiTool,
  AiUsageInput,
  AiUsageRepository,
} from '../../src/billing/interfaces/ai-usage.repository';

export class FakeAiUsageRepository implements AiUsageRepository {
  readonly rows: AiUsageInput[] = [];
  readonly calls: string[] = [];

  record(_tx: unknown, usage: AiUsageInput): Promise<void> {
    this.calls.push('record');
    this.rows.push({ ...usage });
    return Promise.resolve();
  }

  countBetween(
    _tx: unknown,
    userId: string,
    start: Date,
    end: Date,
  ): Promise<Record<AiTool, number>> {
    this.calls.push('countBetween');
    const inside = this.rows.filter(
      (row) =>
        row.userId === userId &&
        row.occurredAt.getTime() >= start.getTime() &&
        row.occurredAt.getTime() < end.getTime(),
    );
    return Promise.resolve({
      resume: inside.filter((row) => row.tool === 'resume').length,
      interview: inside.filter((row) => row.tool === 'interview').length,
    });
  }

  usedTools(_tx: unknown, userId: string): Promise<Record<AiTool, boolean>> {
    this.calls.push('usedTools');
    const mine = this.rows.filter((row) => row.userId === userId);
    return Promise.resolve({
      resume: mine.some((row) => row.tool === 'resume'),
      interview: mine.some((row) => row.tool === 'interview'),
    });
  }

  lockQuota(): Promise<void> {
    this.calls.push('lockQuota');
    return Promise.resolve();
  }
}
