import type { Tx } from '../../database/tx';

export type MentorTrailStatus = 'review' | 'approved' | 'adjust' | 'refused';

export interface MentorTrailRecord {
  id: string;
  mentorId: string;
  name: string;
  careerId: string;
  steps: string[];
  status: MentorTrailStatus;
  submittedAt: Date;
  decidedAt: Date | null;
  version: number;
}

export interface TrailInReview extends MentorTrailRecord {
  mentorName: string;
}

export interface TrailCandidate extends MentorTrailRecord {
  mentorName: string;
  careerName: string;
}

export interface TrailReviewCursor {
  at: Date;
  id: string;
}

export interface TrailReviewQuery {
  status: MentorTrailStatus | null;
  mentorId: string | null;
  careerId: string | null;
  after: TrailReviewCursor | null;
  limit: number;
}

export interface MentorTrailTransition {
  id: string;
  expectedVersion: number;
  expectedStatus: MentorTrailStatus;
  status: MentorTrailStatus;
  decidedAt: Date | null;
}

export interface MentorTrailRepository {
  create(
    tx: Tx,
    record: Omit<MentorTrailRecord, 'status' | 'decidedAt' | 'version'>,
  ): Promise<MentorTrailRecord>;
  lockMentor(tx: Tx, mentorId: string): Promise<void>;
  latestOf(tx: Tx, mentorId: string): Promise<MentorTrailRecord | null>;
  find(tx: Tx, id: string): Promise<MentorTrailRecord | null>;
  transition(tx: Tx, change: MentorTrailTransition): Promise<MentorTrailRecord | null>;
  listInReview(tx: Tx): Promise<TrailInReview[]>;
  listForReview(tx: Tx, query: TrailReviewQuery): Promise<TrailCandidate[]>;
  findCandidate(tx: Tx, id: string): Promise<TrailCandidate | null>;
  listEarlier(tx: Tx, trail: MentorTrailRecord): Promise<MentorTrailRecord[]>;
  countApproved(tx: Tx, mentorIds: readonly string[]): Promise<Map<string, number>>;
}

export const MENTOR_TRAIL_REPOSITORY = Symbol('MENTOR_TRAIL_REPOSITORY');
