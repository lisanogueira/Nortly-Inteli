import type {
  MentorshipDecisionRecord,
  MentorshipDecisionRepository,
} from '../../src/mentorship/interfaces/mentorship-decision.repository';

export class FakeMentorshipDecisionRepository implements MentorshipDecisionRepository {
  readonly rows: MentorshipDecisionRecord[] = [];

  insert(_tx: unknown, record: MentorshipDecisionRecord): Promise<void> {
    if (
      record.compensatesId &&
      this.rows.some((row) => row.compensatesId === record.compensatesId)
    ) {
      return Promise.reject(new Error(`decision ${record.compensatesId} already compensated`));
    }
    this.rows.push({ ...record });
    return Promise.resolve();
  }

  find(_tx: unknown, id: string): Promise<MentorshipDecisionRecord | null> {
    const row = this.rows.find((entry) => entry.id === id);
    return Promise.resolve(row ? { ...row } : null);
  }

  listFor(_tx: unknown, userId: string): Promise<MentorshipDecisionRecord[]> {
    return Promise.resolve(
      this.rows
        .filter((row) => row.userId === userId)
        .sort((a, b) => b.decidedAt.getTime() - a.decidedAt.getTime() || (a.id < b.id ? 1 : -1))
        .map((row) => ({ ...row })),
    );
  }
}
