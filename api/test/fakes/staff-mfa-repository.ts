import type {
  ActivateStaffMfa,
  StaffMfaRecord,
  StaffMfaRepository,
} from '../../src/staff/interfaces/staff-mfa.repository';

export class FakeStaffMfaRepository implements StaffMfaRepository {
  readonly factors = new Map<string, StaffMfaRecord>();

  findByMember(_tx: unknown, memberId: string): Promise<StaffMfaRecord | null> {
    const factor = this.factors.get(memberId);
    return Promise.resolve(factor ? { ...factor } : null);
  }

  savePending(_tx: unknown, memberId: string, pendingSecret: string): Promise<void> {
    const current = this.factors.get(memberId);
    this.factors.set(memberId, {
      memberId,
      secret: current?.secret ?? null,
      pendingSecret,
      enrolledAt: current?.enrolledAt ?? null,
      lastUsedStep: current?.lastUsedStep ?? null,
    });
    return Promise.resolve();
  }

  activatePending(_tx: unknown, activation: ActivateStaffMfa): Promise<boolean> {
    const current = this.factors.get(activation.memberId);
    if (current?.pendingSecret !== activation.pendingSecret || current.enrolledAt !== null) {
      return Promise.resolve(false);
    }
    this.factors.set(activation.memberId, {
      ...current,
      secret: activation.pendingSecret,
      pendingSecret: null,
      enrolledAt: activation.enrolledAt,
      lastUsedStep: activation.step,
    });
    return Promise.resolve(true);
  }

  claimStep(_tx: unknown, memberId: string, step: number): Promise<boolean> {
    const current = this.factors.get(memberId);
    const enrolledAt = current?.enrolledAt ?? null;
    if (!current || enrolledAt === null) return Promise.resolve(false);
    if (current.lastUsedStep !== null && current.lastUsedStep >= step) {
      return Promise.resolve(false);
    }
    this.factors.set(memberId, { ...current, lastUsedStep: step });
    return Promise.resolve(true);
  }

  clear(_tx: unknown, memberId: string): Promise<void> {
    const current = this.factors.get(memberId);
    if (current) {
      this.factors.set(memberId, {
        memberId,
        secret: null,
        pendingSecret: null,
        enrolledAt: null,
        lastUsedStep: null,
      });
    }
    return Promise.resolve();
  }

  enroll(memberId: string, at: Date, secret = 'cipher'): void {
    this.factors.set(memberId, {
      memberId,
      secret,
      pendingSecret: null,
      enrolledAt: at,
      lastUsedStep: null,
    });
  }
}
