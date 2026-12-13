import type { Tx } from '../../database/tx';

export interface NewStaffRecoveryCode {
  id: string;
  codeHash: string;
}

export interface StaffRecoveryCodeRepository {
  replaceAll(tx: Tx, memberId: string, codes: NewStaffRecoveryCode[]): Promise<void>;
  consume(tx: Tx, memberId: string, codeHash: string, at: Date): Promise<boolean>;
  deleteAll(tx: Tx, memberId: string): Promise<void>;
}

export const STAFF_RECOVERY_CODE_REPOSITORY = Symbol('STAFF_RECOVERY_CODE_REPOSITORY');
