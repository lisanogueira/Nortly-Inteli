import type {
  MentorTrailRecord,
  MentorTrailRepository,
  MentorTrailTransition,
  TrailCandidate,
  TrailInReview,
  TrailReviewQuery,
} from '../../src/mentorship/interfaces/mentor-trail.repository';

export class FakeMentorTrailRepository implements MentorTrailRepository {
  readonly trails: MentorTrailRecord[] = [];
  readonly calls: string[] = [];

  create(
    _tx: unknown,
    record: Omit<MentorTrailRecord, 'status' | 'decidedAt' | 'version'>,
  ): Promise<MentorTrailRecord> {
    const trail: MentorTrailRecord = { ...record, status: 'review', decidedAt: null, version: 1 };
    this.trails.push(trail);
    return Promise.resolve({ ...trail });
  }

  lockMentor(): Promise<void> {
    this.calls.push('lockMentor');
    return Promise.resolve();
  }

  latestOf(_tx: unknown, mentorId: string): Promise<MentorTrailRecord | null> {
    this.calls.push('latestOf');
    const own = this.trails
      .filter((trail) => trail.mentorId === mentorId)
      .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime());
    return Promise.resolve(own[0] ? { ...own[0] } : null);
  }

  find(_tx: unknown, id: string): Promise<MentorTrailRecord | null> {
    const trail = this.trails.find((candidate) => candidate.id === id);
    return Promise.resolve(trail ? { ...trail } : null);
  }

  transition(_tx: unknown, change: MentorTrailTransition): Promise<MentorTrailRecord | null> {
    const trail = this.trails.find((candidate) => candidate.id === change.id);
    if (trail?.version !== change.expectedVersion || trail.status !== change.expectedStatus) {
      return Promise.resolve(null);
    }
    trail.status = change.status;
    trail.decidedAt = change.decidedAt;
    trail.version += 1;
    return Promise.resolve({ ...trail });
  }

  listInReview(): Promise<TrailInReview[]> {
    return Promise.resolve(
      this.trails
        .filter((trail) => trail.status === 'review')
        .map((trail) => ({ ...trail, mentorName: trail.mentorId })),
    );
  }

  countApproved(_tx: unknown, mentorIds: readonly string[]): Promise<Map<string, number>> {
    const counts = new Map<string, number>();
    for (const trail of this.trails) {
      if (trail.status === 'approved' && mentorIds.includes(trail.mentorId)) {
        counts.set(trail.mentorId, (counts.get(trail.mentorId) ?? 0) + 1);
      }
    }
    return Promise.resolve(counts);
  }

  listForReview(_tx: unknown, query: TrailReviewQuery): Promise<TrailCandidate[]> {
    const oldestFirst = query.status === 'review';
    const direction = oldestFirst ? 1 : -1;
    const rows = this.trails
      .filter((trail) => query.status === null || trail.status === query.status)
      .filter((trail) => query.mentorId === null || trail.mentorId === query.mentorId)
      .filter((trail) => query.careerId === null || trail.careerId === query.careerId)
      .sort(
        (a, b) =>
          direction * (a.submittedAt.getTime() - b.submittedAt.getTime()) || (a.id < b.id ? -1 : 1),
      )
      .filter((trail) => {
        const { after } = query;
        if (!after) return true;
        const diff = direction * (trail.submittedAt.getTime() - after.at.getTime());
        return diff > 0 || (diff === 0 && trail.id > after.id);
      })
      .slice(0, query.limit);
    return Promise.resolve(rows.map((trail) => this.candidate(trail)));
  }

  findCandidate(_tx: unknown, id: string): Promise<TrailCandidate | null> {
    const trail = this.trails.find((candidate) => candidate.id === id);
    return Promise.resolve(trail ? this.candidate(trail) : null);
  }

  listEarlier(_tx: unknown, trail: MentorTrailRecord): Promise<MentorTrailRecord[]> {
    return Promise.resolve(
      this.trails
        .filter(
          (other) =>
            other.mentorId === trail.mentorId &&
            other.careerId === trail.careerId &&
            other.submittedAt.getTime() < trail.submittedAt.getTime(),
        )
        .sort((a, b) => b.submittedAt.getTime() - a.submittedAt.getTime())
        .map((other) => ({ ...other })),
    );
  }

  private candidate(trail: MentorTrailRecord): TrailCandidate {
    return { ...trail, mentorName: trail.mentorId, careerName: trail.careerId };
  }
}
