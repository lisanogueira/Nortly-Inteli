import type { StaffStage } from '../../common/staff-principal';
import type { Tx } from '../../database/tx';
import type { StaffMemberRecord } from './staff-member.repository';

export type StaffSessionStage = StaffStage;

export interface StaffSessionRecord {
  id: string;
  memberId: string;
  tokenHash: string;
  csrfTokenHash: string;
  stage: StaffSessionStage;
  mfaFailures: number;
  mfaVerifiedAt: Date | null;
  lastActivityAt: Date;
  absoluteExpiresAt: Date;
  createdAt: Date;
  revokedAt: Date | null;
}

export interface StaffSessionWithMember {
  session: StaffSessionRecord;
  member: StaffMemberRecord;
}

export interface StaffSessionMfaState {
  stage: StaffSessionStage;
  mfaVerifiedAt: Date | null;
  mfaFailures: number;
}

export interface StaffSessionPurgeCutoffs {
  endedBefore: Date;
  lastActivityBefore: Date;
}

export interface StaffSessionRepository {
  insert(tx: Tx, session: StaffSessionRecord): Promise<void>;
  findByTokenHash(tx: Tx, tokenHash: string): Promise<StaffSessionWithMember | null>;
  updateActivity(tx: Tx, id: string, at: Date): Promise<void>;
  replaceTokens(tx: Tx, id: string, tokenHash: string, csrfTokenHash: string): Promise<void>;
  setMfaState(tx: Tx, id: string, state: StaffSessionMfaState): Promise<void>;
  recordMfaFailure(tx: Tx, id: string): Promise<number>;
  revoke(tx: Tx, id: string, at: Date): Promise<void>;
  revokeAllFor(tx: Tx, memberId: string, at: Date, exceptId: string | null): Promise<number>;
  lastActivityOf(tx: Tx, memberIds: readonly string[]): Promise<Map<string, Date>>;
  deleteEnded(tx: Tx, cutoffs: StaffSessionPurgeCutoffs): Promise<number>;
}

export const STAFF_SESSION_REPOSITORY = Symbol('STAFF_SESSION_REPOSITORY');
