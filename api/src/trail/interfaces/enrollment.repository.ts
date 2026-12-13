import type { Tx } from '../../database/tx';

export interface EnrollmentRecord {
  careerId: string;
}

export interface EnrollmentRepository {
  enroll(tx: Tx, userId: string, careerId: string, enrolledAt: Date): Promise<void>;
  lock(tx: Tx, userId: string): Promise<void>;
  switchCareer(tx: Tx, userId: string, careerId: string): Promise<void>;
  find(tx: Tx, userId: string): Promise<EnrollmentRecord | null>;
  findCareerId(tx: Tx, userId: string): Promise<string | null>;
}

export const ENROLLMENT_REPOSITORY = Symbol('ENROLLMENT_REPOSITORY');
