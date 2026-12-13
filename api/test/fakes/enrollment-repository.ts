import type {
  EnrollmentRecord,
  EnrollmentRepository,
} from '../../src/trail/interfaces/enrollment.repository';

export class FakeEnrollmentRepository implements EnrollmentRepository {
  readonly enrollments = new Map<string, string>();
  readonly calls: string[] = [];

  enroll(_tx: unknown, userId: string, careerId: string): Promise<void> {
    if (!this.enrollments.has(userId)) this.enrollments.set(userId, careerId);
    return Promise.resolve();
  }

  lock(): Promise<void> {
    this.calls.push('lock');
    return Promise.resolve();
  }

  switchCareer(_tx: unknown, userId: string, careerId: string): Promise<void> {
    this.calls.push('switchCareer');
    this.enrollments.set(userId, careerId);
    return Promise.resolve();
  }

  find(_tx: unknown, userId: string): Promise<EnrollmentRecord | null> {
    this.calls.push('find');
    const careerId = this.enrollments.get(userId);
    if (!careerId) return Promise.resolve(null);
    return Promise.resolve({ careerId });
  }

  findCareerId(_tx: unknown, userId: string): Promise<string | null> {
    return Promise.resolve(this.enrollments.get(userId) ?? null);
  }
}
