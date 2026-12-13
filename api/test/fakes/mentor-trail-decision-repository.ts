import type {
  MentorTrailDecisionRecord,
  MentorTrailDecisionRepository,
} from '../../src/mentorship/interfaces/mentor-trail-decision.repository';

export class FakeMentorTrailDecisionRepository implements MentorTrailDecisionRepository {
  readonly rows: MentorTrailDecisionRecord[] = [];

  insert(_tx: unknown, record: MentorTrailDecisionRecord): Promise<void> {
    if (
      record.compensatesId &&
      this.rows.some((row) => row.compensatesId === record.compensatesId)
    ) {
      return Promise.reject(new Error(`decision ${record.compensatesId} already compensated`));
    }
    this.rows.push({ ...record });
    return Promise.resolve();
  }

  find(_tx: unknown, id: string): Promise<MentorTrailDecisionRecord | null> {
    const row = this.rows.find((entry) => entry.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  listFor(_tx: unknown, trailId: string): Promise<MentorTrailDecisionRecord[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.trailId === trailId)
        .sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime() || (a.id < b.id ? 1 : -1))
        .map((row) => ({ ...row })),
    );
  }
}
