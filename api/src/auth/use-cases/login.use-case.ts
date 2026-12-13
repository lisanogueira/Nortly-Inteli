import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../common/app-error';
import { normalizeEmail } from '../../common/email';
import { DatabaseService } from '../../database/database.service';
import { dummyPasswordHash } from '../domain/dummy-password-hash';
import { toUser } from '../domain/user-view';
import { PASSWORD_HASHER, type PasswordHasher } from '../interfaces/password-hasher';
import { PLAN_TIER_READER, type PlanTierReader } from '../interfaces/plan-tier-reader';
import { USER_REPOSITORY, type UserRepository } from '../interfaces/user.repository';
import { LoginThrottle } from '../login-throttle';
import { SessionIssuer, type SignedInSession } from '../session-issuer';

export interface LoginInput {
  email: string;
  password: string;
}

@Injectable()
export class LoginUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
    @Inject(SessionIssuer) private readonly sessions: SessionIssuer,
    @Inject(LoginThrottle) private readonly throttle: LoginThrottle,
  ) {}

  async execute(input: LoginInput): Promise<SignedInSession> {
    const email = normalizeEmail(input.email);
    this.throttle.assertAllowed(email);
    const user = await this.database.transaction((tx) => this.users.findByEmail(tx, email));
    const valid = await this.hasher.verify(user?.passwordHash ?? dummyPasswordHash, input.password);
    if (!user?.passwordHash || !valid) {
      this.throttle.recordFailure(email);
      throw new UnauthorizedError('invalid_credentials', 'Invalid email or password');
    }
    this.throttle.clear(email);
    return this.database.transaction(async (tx) => {
      const tokens = await this.sessions.issue(tx, user);
      const plan = await this.planTiers.tierOf(tx, user.id);
      return { ...tokens, user: toUser(user, plan) };
    });
  }
}
