import type {
  NewUser,
  OnboardingChange,
  UserRecord,
  UserRepository,
} from '../../src/auth/interfaces/user.repository';
import { normalizeEmail } from '../../src/common/email';

export class FakeUserRepository implements UserRepository {
  readonly users: UserRecord[] = [];
  readonly closedAt = new Map<string, Date>();
  readonly passwordChangedAt = new Map<string, Date>();

  constructor(seed: UserRecord[] = []) {
    this.users.push(...seed.map((user) => ({ ...user })));
  }

  findByEmail(_tx: unknown, email: string): Promise<UserRecord | null> {
    const normalized = normalizeEmail(email);
    return Promise.resolve(this.users.find((user) => user.email === normalized) ?? null);
  }

  findById(_tx: unknown, id: string): Promise<UserRecord | null> {
    return Promise.resolve(this.users.find((user) => user.id === id) ?? null);
  }

  findByPhone(_tx: unknown, phone: string): Promise<UserRecord | null> {
    return Promise.resolve(this.users.find((user) => user.phone === phone) ?? null);
  }

  applyOnboarding(_tx: unknown, id: string, change: OnboardingChange): Promise<UserRecord> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (!user) return Promise.reject(new Error(`user ${id} not found`));
    user.name = change.name;
    user.phone = change.phone;
    user.onboardingCompletedAt = change.completedAt;
    return Promise.resolve({ ...user });
  }

  create(_tx: unknown, user: NewUser): Promise<UserRecord> {
    const { passwordChangedAt, ...rest } = user;
    const record: UserRecord = {
      phone: null,
      passwordHash: null,
      role: 'user',
      onboardingCompletedAt: null,
      ...rest,
      email: normalizeEmail(user.email),
    };
    this.users.push(record);
    if (passwordChangedAt) this.passwordChangedAt.set(record.id, passwordChangedAt);
    return Promise.resolve({ ...record });
  }

  close(_tx: unknown, id: string, change: { email: string; closedAt: Date }): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (user) {
      user.email = change.email;
      user.phone = null;
    }
    this.closedAt.set(id, change.closedAt);
    return Promise.resolve();
  }

  changePassword(
    _tx: unknown,
    id: string,
    change: { passwordHash: string; changedAt: Date },
  ): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (user) user.passwordHash = change.passwordHash;
    this.passwordChangedAt.set(id, change.changedAt);
    return Promise.resolve();
  }

  clearPassword(_tx: unknown, id: string, changedAt: Date): Promise<void> {
    const user = this.users.find((candidate) => candidate.id === id);
    if (user) user.passwordHash = null;
    this.passwordChangedAt.set(id, changedAt);
    return Promise.resolve();
  }

  isOpen(_tx: unknown, id: string): Promise<boolean> {
    return Promise.resolve(this.users.some((user) => user.id === id) && !this.closedAt.has(id));
  }

  findPasswordChangedAt(_tx: unknown, id: string): Promise<Date | null> {
    return Promise.resolve(this.passwordChangedAt.get(id) ?? null);
  }

  deleteClosedBefore(_tx: unknown, cutoff: Date): Promise<number> {
    const doomed = [...this.closedAt].filter(([, at]) => at.getTime() <= cutoff.getTime());
    for (const [id] of doomed) {
      this.closedAt.delete(id);
      const index = this.users.findIndex((user) => user.id === id);
      if (index >= 0) this.users.splice(index, 1);
    }
    return Promise.resolve(doomed.length);
  }
}
