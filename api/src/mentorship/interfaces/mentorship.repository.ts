import type { Tx } from '../../database/tx';

export type MentorshipStatus = 'pending' | 'verified' | 'refused';

export interface MentorshipRecord {
  userId: string;
  status: MentorshipStatus;
  jobTitle: string;
  reason: string;
  linkedinUrl: string;
  bio: string;
  submittedAt: Date;
  decidedAt: Date | null;
  version: number;
  currentApplicationId: string | null;
}

export interface PendingMentorship extends MentorshipRecord {
  name: string;
  email: string;
}

export interface MentorshipCandidate extends MentorshipRecord {
  name: string;
  email: string;
}

export interface MentorshipReviewCursor {
  at: Date | null;
  userId: string;
}

export interface MentorshipReviewQuery {
  status: MentorshipStatus | null;
  search: string | null;
  after: MentorshipReviewCursor | null;
  limit: number;
}

export interface NewMentorshipApplication {
  id: string;
  userId: string;
  jobTitle: string;
  reason: string;
  linkedinUrl: string;
  submittedAt: Date;
}

export interface MentorshipApplicationRecord extends NewMentorshipApplication {
  status: MentorshipStatus;
  decidedAt: Date | null;
}

export interface MentorshipTransition {
  userId: string;
  expectedVersion: number;
  expectedStatus: MentorshipStatus;
  status: MentorshipStatus;
  decidedAt: Date | null;
}

export interface MentorshipRepository {
  find(tx: Tx, userId: string): Promise<MentorshipRecord | null>;
  submitApplication(tx: Tx, application: NewMentorshipApplication): Promise<MentorshipRecord>;
  listApplications(tx: Tx, userId: string): Promise<MentorshipApplicationRecord[]>;
  transition(tx: Tx, change: MentorshipTransition): Promise<MentorshipRecord | null>;
  listPending(tx: Tx): Promise<PendingMentorship[]>;
  listForReview(tx: Tx, query: MentorshipReviewQuery): Promise<MentorshipCandidate[]>;
  findCandidate(tx: Tx, userId: string): Promise<MentorshipCandidate | null>;
  listVerified(tx: Tx): Promise<MentorshipRecord[]>;
  verifiedAmong(tx: Tx, userIds: readonly string[]): Promise<Set<string>>;
  setBio(tx: Tx, userId: string, bio: string): Promise<void>;
}

export const MENTORSHIP_REPOSITORY = Symbol('MENTORSHIP_REPOSITORY');
