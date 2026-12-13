import type { StaffRole } from '../../common/staff-principal';
import type { Tx } from '../../database/tx';

export type { StaffRole };

export type StaffStatus = 'active' | 'revoked';

export interface StaffMemberRecord {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  status: StaffStatus;
  googleSubject: string | null;
  createdAt: Date;
  revokedAt: Date | null;
  version: number;
}

export interface NewStaffMember {
  id: string;
  email: string;
  name: string;
  role: StaffRole;
  createdAt: Date;
}

export interface StaffMemberChange {
  id: string;
  expectedVersion: number;
  role?: StaffRole | undefined;
  revokedAt?: Date | undefined;
}

export interface StaffMemberRepository {
  insert(tx: Tx, member: NewStaffMember): Promise<StaffMemberRecord>;
  findById(tx: Tx, id: string): Promise<StaffMemberRecord | null>;
  findByIds(tx: Tx, ids: readonly string[]): Promise<StaffMemberRecord[]>;
  findByEmail(tx: Tx, email: string): Promise<StaffMemberRecord | null>;
  findByGoogleSubject(tx: Tx, subject: string): Promise<StaffMemberRecord | null>;
  bindGoogleSubject(tx: Tx, id: string, subject: string): Promise<boolean>;
  list(tx: Tx): Promise<StaffMemberRecord[]>;
  lockFounders(tx: Tx): Promise<void>;
  countActiveFounders(tx: Tx): Promise<number>;
  changeIfVersion(tx: Tx, change: StaffMemberChange): Promise<boolean>;
}

export const STAFF_MEMBER_REPOSITORY = Symbol('STAFF_MEMBER_REPOSITORY');
