import type {
  MentorshipApplicationRecord,
  MentorshipCandidate,
  MentorshipReviewCursor,
  MentorshipReviewQuery,
  MentorshipRecord,
  MentorshipRepository,
  MentorshipTransition,
  NewMentorshipApplication,
  PendingMentorship,
} from '../../src/mentorship/interfaces/mentorship.repository';

function compareKeys(left: Date | null, right: Date | null, direction: 1 | -1): number {
  if (left === null || right === null) return (left === null ? 1 : 0) - (right === null ? 1 : 0);
  return (left.getTime() - right.getTime()) * direction;
}

function reviewKey(record: MentorshipRecord, status: MentorshipReviewQuery['status']) {
  if (status === 'pending') return { at: record.submittedAt, direction: 1 as const };
  if (status === null) return { at: record.submittedAt, direction: -1 as const };
  return { at: record.decidedAt, direction: -1 as const };
}

function compareReview(
  left: { at: Date | null; userId: string },
  right: { at: Date | null; userId: string },
  direction: 1 | -1,
): number {
  return compareKeys(left.at, right.at, direction) || left.userId.localeCompare(right.userId);
}

export class FakeMentorshipRepository implements MentorshipRepository {
  readonly records = new Map<string, MentorshipRecord>();
  readonly applications = new Map<string, MentorshipApplicationRecord>();
  readonly people = new Map<string, { name: string; email: string }>();
  readonly closed = new Set<string>();

  candidate(record: MentorshipRecord): MentorshipCandidate {
    return {
      ...record,
      name: this.people.get(record.userId)?.name ?? record.userId,
      email: this.people.get(record.userId)?.email ?? `${record.userId}@nortly.dev`,
    };
  }

  listForReview(_tx: unknown, query: MentorshipReviewQuery): Promise<MentorshipCandidate[]> {
    const search = query.search?.toLowerCase() ?? null;
    const after: MentorshipReviewCursor | null = query.after;
    const matches = (candidate: MentorshipCandidate): boolean =>
      search === null ||
      candidate.name.toLowerCase().includes(search) ||
      candidate.email.toLowerCase().includes(search);
    const keyed = [...this.records.values()]
      .filter((record) => query.status === null || record.status === query.status)
      .filter((record) => !this.closed.has(record.userId))
      .map((record) => this.candidate(record))
      .filter(matches)
      .map((candidate) => ({ candidate, ...reviewKey(candidate, query.status) }));
    return Promise.resolve(
      keyed
        .filter(
          (entry) =>
            after === null ||
            compareReview(
              { at: entry.at, userId: entry.candidate.userId },
              after,
              entry.direction,
            ) > 0,
        )
        .sort((left, right) =>
          compareReview(
            { at: left.at, userId: left.candidate.userId },
            { at: right.at, userId: right.candidate.userId },
            left.direction,
          ),
        )
        .slice(0, query.limit)
        .map((entry) => entry.candidate),
    );
  }

  findCandidate(_tx: unknown, userId: string): Promise<MentorshipCandidate | null> {
    const record = this.records.get(userId);
    return Promise.resolve(record && !this.closed.has(userId) ? this.candidate(record) : null);
  }

  find(_tx: unknown, userId: string): Promise<MentorshipRecord | null> {
    return Promise.resolve(this.records.get(userId) ?? null);
  }

  submitApplication(
    _tx: unknown,
    application: NewMentorshipApplication,
  ): Promise<MentorshipRecord> {
    const { id, ...fields } = application;
    this.applications.set(id, { ...application, status: 'pending', decidedAt: null });
    const existing = this.records.get(application.userId);
    const saved: MentorshipRecord = {
      bio: existing?.bio ?? '',
      ...fields,
      status: 'pending',
      decidedAt: null,
      version: existing ? existing.version + 1 : 1,
      currentApplicationId: id,
    };
    this.records.set(application.userId, saved);
    return Promise.resolve({ ...saved });
  }

  listApplications(_tx: unknown, userId: string): Promise<MentorshipApplicationRecord[]> {
    return Promise.resolve(
      [...this.applications.values()]
        .filter((entry) => entry.userId === userId)
        .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
        .map((entry) => ({ ...entry })),
    );
  }

  transition(_tx: unknown, change: MentorshipTransition): Promise<MentorshipRecord | null> {
    const record = this.records.get(change.userId);
    if (record?.version !== change.expectedVersion || record.status !== change.expectedStatus) {
      return Promise.resolve(null);
    }
    record.status = change.status;
    record.decidedAt = change.decidedAt;
    record.version += 1;
    const current = record.currentApplicationId
      ? this.applications.get(record.currentApplicationId)
      : undefined;
    if (current) {
      current.status = change.status;
      current.decidedAt = change.decidedAt;
    }
    return Promise.resolve({ ...record });
  }

  listPending(): Promise<PendingMentorship[]> {
    return Promise.resolve(
      [...this.records.values()]
        .filter((record) => record.status === 'pending')
        .sort((a, b) => a.submittedAt.getTime() - b.submittedAt.getTime())
        .map((record) => this.candidate(record)),
    );
  }

  listVerified(): Promise<MentorshipRecord[]> {
    return Promise.resolve([...this.records.values()].filter((r) => r.status === 'verified'));
  }

  verifiedAmong(_tx: unknown, userIds: readonly string[]): Promise<Set<string>> {
    return Promise.resolve(
      new Set(userIds.filter((id) => this.records.get(id)?.status === 'verified')),
    );
  }

  setBio(_tx: unknown, userId: string, bio: string): Promise<void> {
    const record = this.records.get(userId);
    if (record) record.bio = bio;
    return Promise.resolve();
  }
}
