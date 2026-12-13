import type { Tx } from '../../database/tx';
import type { StaffRole } from './staff-member.repository';

export interface StaffInviteRecord {
  id: string;
  email: string;
  role: StaffRole;
  tokenHash: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  acceptedAt: Date | null;
  revokedAt: Date | null;
  mailId: string | null;
}

export interface NewStaffInvite {
  id: string;
  email: string;
  role: StaffRole;
  tokenHash: string;
  createdBy: string;
  createdAt: Date;
  expiresAt: Date;
  mailId: string;
}

export interface StaffInviteRotation {
  tokenHash: string;
  expiresAt: Date;
  mailId: string;
}

export interface StaffInviteRepository {
  lockEmail(tx: Tx, email: string): Promise<void>;
  insert(tx: Tx, invite: NewStaffInvite): Promise<StaffInviteRecord>;
  findById(tx: Tx, id: string): Promise<StaffInviteRecord | null>;
  findByTokenHash(tx: Tx, tokenHash: string): Promise<StaffInviteRecord | null>;
  findOpenByEmail(tx: Tx, email: string, at: Date): Promise<StaffInviteRecord | null>;
  list(tx: Tx): Promise<StaffInviteRecord[]>;
  rotate(tx: Tx, id: string, rotation: StaffInviteRotation): Promise<boolean>;
  revoke(tx: Tx, id: string, at: Date): Promise<boolean>;
  markAccepted(tx: Tx, id: string, at: Date): Promise<boolean>;
}

export const STAFF_INVITE_REPOSITORY = Symbol('STAFF_INVITE_REPOSITORY');
