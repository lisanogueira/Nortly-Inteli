import type { Role } from '../../common/principal';
import type { Tx } from '../../database/tx';

export type UserProvider = 'email' | 'google' | 'github';

export interface UserRecord {
  id: string;
  email: string;
  name: string;
  phone: string | null;
  passwordHash: string | null;
  provider: UserProvider;
  role: Role;
  onboardingCompletedAt: Date | null;
}

export type NewUser = Pick<UserRecord, 'id' | 'email' | 'name' | 'provider'> &
  Partial<Pick<UserRecord, 'phone' | 'passwordHash' | 'role' | 'onboardingCompletedAt'>> & {
    passwordChangedAt?: Date | null;
  };

export interface OnboardingChange {
  name: string;
  phone: string | null;
  completedAt: Date;
}

export interface UserRepository {
  findById(tx: Tx, id: string): Promise<UserRecord | null>;
  findByEmail(tx: Tx, email: string): Promise<UserRecord | null>;
  findByPhone(tx: Tx, phone: string): Promise<UserRecord | null>;
  create(tx: Tx, user: NewUser): Promise<UserRecord>;
  applyOnboarding(tx: Tx, id: string, change: OnboardingChange): Promise<UserRecord>;
  close(tx: Tx, id: string, change: { email: string; closedAt: Date }): Promise<void>;
  changePassword(
    tx: Tx,
    id: string,
    change: { passwordHash: string; changedAt: Date },
  ): Promise<void>;
  clearPassword(tx: Tx, id: string, changedAt: Date): Promise<void>;
  isOpen(tx: Tx, id: string): Promise<boolean>;
  findPasswordChangedAt(tx: Tx, id: string): Promise<Date | null>;
  deleteClosedBefore(tx: Tx, cutoff: Date): Promise<number>;
}

export const USER_REPOSITORY = Symbol('USER_REPOSITORY');
