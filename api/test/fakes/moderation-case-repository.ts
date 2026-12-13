import type {
  CaseDecisionRecord,
  CaseListQuery,
  CaseReasonCounts,
  CaseRecord,
  CaseReopenChange,
  CaseResolveChange,
  CaseTarget,
  ModerationCaseRepository,
  OpenCaseSummary,
} from '../../src/moderation/interfaces/moderation-case.repository';

function sortAt(record: CaseRecord, order: CaseListQuery['order']): number {
  if (order === 'due') return record.dueAt.getTime();
  if (order === 'resolved') return (record.resolvedAt ?? record.openedAt).getTime();
  return record.openedAt.getTime();
}

function compare(order: CaseListQuery['order']) {
  return (a: CaseRecord, b: CaseRecord): number => {
    const diff = sortAt(a, order) - sortAt(b, order);
    const ordered = order === 'due' ? diff : -diff;
    return ordered !== 0 ? ordered : a.id < b.id ? -1 : 1;
  };
}

function isAfter(record: CaseRecord, query: CaseListQuery): boolean {
  if (!query.after) return true;
  const at = sortAt(record, query.order);
  const cursorAt = query.after.at.getTime();
  const later = query.order === 'due' ? at > cursorAt : at < cursorAt;
  return later || (at === cursorAt && record.id > query.after.id);
}

export class FakeModerationCaseRepository implements ModerationCaseRepository {
  readonly cases: CaseRecord[] = [];
  readonly decisions: CaseDecisionRecord[] = [];

  summarizeOpen(_tx: unknown, at: Date): Promise<OpenCaseSummary> {
    const open = this.cases.filter((row) => row.status === 'open');
    const due = open.map((row) => row.dueAt.getTime());
    return Promise.resolve({
      count: open.length,
      overdue: open.filter((row) => row.dueAt.getTime() < at.getTime()).length,
      oldestDueAt: due.length === 0 ? null : new Date(Math.min(...due)),
    });
  }

  lockTarget(): Promise<void> {
    return Promise.resolve();
  }

  findOpenFor(_tx: unknown, target: CaseTarget): Promise<CaseRecord | null> {
    const found = this.cases.find(
      (row) =>
        row.targetType === target.type && row.targetId === target.id && row.status === 'open',
    );
    return Promise.resolve(found ? { ...found } : null);
  }

  insert(_tx: unknown, record: CaseRecord): Promise<void> {
    const duplicate = this.cases.some(
      (row) =>
        record.status === 'open' &&
        row.status === 'open' &&
        row.targetType === record.targetType &&
        row.targetId === record.targetId,
    );
    if (duplicate) return Promise.reject(new Error('open case already exists for the target'));
    this.cases.push({ ...record });
    return Promise.resolve();
  }

  addReport(_tx: unknown, id: string, reasons: CaseReasonCounts): Promise<CaseRecord> {
    const row = this.mustFind(id);
    row.reportCount += 1;
    row.reasons = { ...reasons };
    return Promise.resolve({ ...row });
  }

  find(_tx: unknown, id: string): Promise<CaseRecord | null> {
    const row = this.cases.find((entry) => entry.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  list(_tx: unknown, query: CaseListQuery): Promise<CaseRecord[]> {
    return Promise.resolve(
      this.cases
        .filter(
          (row) =>
            (query.status === null || row.status === query.status) &&
            (query.targetType === null || row.targetType === query.targetType) &&
            (query.overdueAt === null ||
              (row.status === 'open' && row.dueAt.getTime() < query.overdueAt.getTime())) &&
            isAfter(row, query),
        )
        .sort(compare(query.order))
        .slice(0, query.limit)
        .map((row) => ({ ...row })),
    );
  }

  resolve(_tx: unknown, change: CaseResolveChange): Promise<CaseRecord | null> {
    const row = this.cases.find((entry) => entry.id === change.id);
    if (row?.version !== change.expectedVersion || row.status !== 'open') {
      return Promise.resolve(null);
    }
    Object.assign(row, {
      status: 'resolved',
      resolution: change.resolution,
      resolvedAt: change.resolvedAt,
      version: row.version + 1,
    });
    return Promise.resolve({ ...row });
  }

  reopen(_tx: unknown, change: CaseReopenChange): Promise<CaseRecord | null> {
    const row = this.cases.find((entry) => entry.id === change.id);
    if (row?.version !== change.expectedVersion || row.status !== 'resolved') {
      return Promise.resolve(null);
    }
    Object.assign(row, {
      status: 'open',
      resolution: null,
      resolvedAt: null,
      version: row.version + 1,
    });
    return Promise.resolve({ ...row });
  }

  insertDecision(_tx: unknown, record: CaseDecisionRecord): Promise<void> {
    this.decisions.push({ ...record });
    return Promise.resolve();
  }

  findDecision(_tx: unknown, id: string): Promise<CaseDecisionRecord | null> {
    const row = this.decisions.find((entry) => entry.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  listDecisions(_tx: unknown, caseId: string): Promise<CaseDecisionRecord[]> {
    return Promise.resolve(
      this.decisions
        .filter((row) => row.caseId === caseId)
        .sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime() || (a.id < b.id ? 1 : -1))
        .map((row) => ({ ...row })),
    );
  }

  countOthersByAuthor(_tx: unknown, authorId: string, excludingId: string): Promise<number> {
    return Promise.resolve(
      this.cases.filter((row) => row.authorId === authorId && row.id !== excludingId).length,
    );
  }

  listByAuthor(_tx: unknown, authorId: string): Promise<CaseRecord[]> {
    return Promise.resolve(
      this.cases
        .filter((row) => row.authorId === authorId)
        .sort((a, b) => b.openedAt.getTime() - a.openedAt.getTime() || (a.id < b.id ? -1 : 1))
        .map((row) => ({ ...row })),
    );
  }

  forgetAuthor(_tx: unknown, authorId: string): Promise<number> {
    const rows = this.cases.filter((row) => row.authorId === authorId);
    for (const row of rows) Object.assign(row, { authorId: null, evidence: null });
    return Promise.resolve(rows.length);
  }

  purgeEvidence(_tx: unknown, resolvedBefore: Date, at: Date): Promise<number> {
    const rows = this.cases.filter(
      (row) =>
        row.status === 'resolved' &&
        row.resolvedAt !== null &&
        row.resolvedAt.getTime() < resolvedBefore.getTime() &&
        row.evidencePurgedAt === null,
    );
    for (const row of rows) Object.assign(row, { evidence: null, evidencePurgedAt: at });
    return Promise.resolve(rows.length);
  }

  private mustFind(id: string): CaseRecord {
    const row = this.cases.find((entry) => entry.id === id);
    if (!row) throw new Error(`case ${id} not found`);
    return row;
  }
}
