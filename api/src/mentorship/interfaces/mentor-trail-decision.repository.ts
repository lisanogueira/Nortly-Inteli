import type { Tx } from '../../database/tx';

export type MentorTrailDecisionKind = 'approved' | 'adjust' | 'refused' | 'undo';

export interface MentorTrailDecisionRecord {
  id: string;
  trailId: string;
  decision: MentorTrailDecisionKind;
  message: string | null;
  actorId: string;
  resultingVersion: number;
  compensatesId: string | null;
  decidedAt: Date;
}

export interface MentorTrailDecisionRepository {
  insert(tx: Tx, record: MentorTrailDecisionRecord): Promise<void>;
  find(tx: Tx, id: string): Promise<MentorTrailDecisionRecord | null>;
  listFor(tx: Tx, trailId: string): Promise<MentorTrailDecisionRecord[]>;
}

export const MENTOR_TRAIL_DECISION_REPOSITORY = Symbol('MENTOR_TRAIL_DECISION_REPOSITORY');
