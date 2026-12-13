import type {
  ComparableAnalysisQuery,
  ResumeAnalysisRecord,
  ResumeAnalysisRepository,
} from '../../src/ai-tools/interfaces/resume-analysis.repository';

function newestFirst(a: ResumeAnalysisRecord, b: ResumeAnalysisRecord): number {
  return b.createdAt.getTime() - a.createdAt.getTime();
}

export class FakeResumeAnalysisRepository implements ResumeAnalysisRepository {
  readonly rows: ResumeAnalysisRecord[] = [];

  create(_tx: unknown, record: ResumeAnalysisRecord): Promise<void> {
    this.rows.push({ ...record });
    return Promise.resolve();
  }

  latest(_tx: unknown, userId: string): Promise<ResumeAnalysisRecord | null> {
    const mine = this.rows
      .filter((row) => row.userId === userId && row.modelId !== null)
      .sort(newestFirst);
    return Promise.resolve(mine[0] ? { ...mine[0] } : null);
  }

  previousComparable(
    _tx: unknown,
    query: ComparableAnalysisQuery,
  ): Promise<ResumeAnalysisRecord | null> {
    const matches = this.rows
      .filter(
        (row) =>
          row.userId === query.userId &&
          row.modelId !== null &&
          row.careerId === query.careerId &&
          row.withJobDescription === query.withJobDescription &&
          row.createdAt.getTime() < query.before.getTime(),
      )
      .sort(newestFirst);
    return Promise.resolve(matches[0] ? { ...matches[0] } : null);
  }

  count(_tx: unknown, userId: string): Promise<number> {
    return Promise.resolve(this.rows.filter((row) => row.userId === userId).length);
  }

  deleteAll(_tx: unknown, userId: string): Promise<void> {
    const kept = this.rows.filter((row) => row.userId !== userId);
    this.rows.splice(0, this.rows.length, ...kept);
    return Promise.resolve();
  }
}
