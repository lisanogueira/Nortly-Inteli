import type { Tx } from '../../database/tx';

export interface StaffMfaRecord {
  memberId: string;
  secret: string | null;
  pendingSecret: string | null;
  enrolledAt: Date | null;
  lastUsedStep: number | null;
}

export interface ActivateStaffMfa {
  memberId: string;
  pendingSecret: string;
  enrolledAt: Date;
  step: number;
}

export interface StaffMfaRepository {
  findByMember(tx: Tx, memberId: string): Promise<StaffMfaRecord | null>;
  savePending(tx: Tx, memberId: string, pendingSecret: string): Promise<void>;
  activatePending(tx: Tx, activation: ActivateStaffMfa): Promise<boolean>;
  claimStep(tx: Tx, memberId: string, step: number): Promise<boolean>;
  clear(tx: Tx, memberId: string): Promise<void>;
}

export const STAFF_MFA_REPOSITORY = Symbol('STAFF_MFA_REPOSITORY');
