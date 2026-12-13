import type {
  NewReport,
  ReportedTarget,
  ReportRepository,
  ReportTargetType,
} from '../../src/community/interfaces/report.repository';

export class FakeReportRepository implements ReportRepository {
  readonly reports: NewReport[] = [];
  readonly targets = new Set<string>();
  readonly snapshots = new Map<string, Partial<ReportedTarget>>();

  addTarget(
    targetType: ReportTargetType,
    targetId: string,
    snapshot: Partial<ReportedTarget> = {},
  ): void {
    this.targets.add(`${targetType}:${targetId}`);
    this.snapshots.set(`${targetType}:${targetId}`, snapshot);
  }

  insertIfAbsent(_tx: unknown, report: NewReport): Promise<boolean> {
    const exists = this.reports.some(
      (candidate) =>
        candidate.reporterId === report.reporterId &&
        candidate.targetType === report.targetType &&
        candidate.targetId === report.targetId,
    );
    if (!exists) this.reports.push({ ...report });
    return Promise.resolve(!exists);
  }

  reportedBy(
    _tx: unknown,
    reporterId: string,
  ): Promise<{ targetType: ReportTargetType; targetId: string }[]> {
    return Promise.resolve(
      this.reports
        .filter((report) => report.reporterId === reporterId)
        .map(({ targetType, targetId }) => ({ targetType, targetId })),
    );
  }

  describeTarget(
    _tx: unknown,
    targetType: ReportTargetType,
    targetId: string,
  ): Promise<ReportedTarget | null> {
    const key = `${targetType}:${targetId}`;
    if (!this.targets.has(key)) return Promise.resolve(null);
    return Promise.resolve({
      authorId: 'author',
      authorName: 'Autora',
      excerpt: 'Texto do alvo',
      createdAt: new Date('2026-10-20T12:00:00Z'),
      context: null,
      ...this.snapshots.get(key),
    });
  }

  deleteByReporter(_tx: unknown, reporterId: string): Promise<void> {
    for (let index = this.reports.length - 1; index >= 0; index -= 1) {
      if (this.reports[index]?.reporterId === reporterId) this.reports.splice(index, 1);
    }
    return Promise.resolve();
  }
}
