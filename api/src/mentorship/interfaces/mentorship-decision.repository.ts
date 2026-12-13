import type { Tx } from '../../database/tx';

export type MentorshipDecisionKind = 'verified' | 'refused' | 'undo';

export interface MentorChecklist {
  linkedinMatches: boolean;
  roleConfirmed: boolean;
  motivationAdequate: boolean;
}

export interface MentorshipDecisionRecord {
  id: string;
  userId: string;
  applicationId: string;
  decision: MentorshipDecisionKind;
  reason: string | null;
  checklist: MentorChecklist | null;
  actorId: string;
  resultingVersion: number;
  compensatesId: string | null;
  decidedAt: Date;
}

export interface MentorshipDecisionRepository {
  insert(tx: Tx, record: MentorshipDecisionRecord): Promise<void>;
  find(tx: Tx, id: string): Promise<MentorshipDecisionRecord | null>;
  listFor(tx: Tx, userId: string): Promise<MentorshipDecisionRecord[]>;
}

export const MENTORSHIP_DECISION_REPOSITORY = Symbol('MENTORSHIP_DECISION_REPOSITORY');
