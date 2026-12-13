import { Inject, Injectable } from '@nestjs/common';
import { z } from 'zod';
import {
  PASSWORD_HASHER,
  PLAN_TIER_READER,
  SessionIssuer,
  toUser,
  USER_REPOSITORY,
  type PasswordHasher,
  type PlanTierReader,
  type SessionTokens,
  type User,
  type UserRepository,
} from '../../auth';
import { ConflictError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { normalizeEmail } from '../../common/email';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { retryOnUniqueViolation } from '../../database/retry-unique-violation';
import type { Tx } from '../../database/tx';
import type { RegisterBody } from '../dtos/onboarding.dto';
import { OnboardingWriter, type OnboardingOutcome } from '../onboarding-writer';

export interface RegisterOutcome extends SessionTokens {
  careerId: string;
  firstTaskId: string | null;
  user: User;
}

interface EmailCredentials {
  email: string;
  passwordHash: string;
}

function invalidAccount(): UnprocessableError {
  return new UnprocessableError('invalid_account', 'Email and password are required');
}

@Injectable()
export class RegisterUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_HASHER) private readonly hasher: PasswordHasher,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
    @Inject(SessionIssuer) private readonly sessions: SessionIssuer,
    @Inject(OnboardingWriter) private readonly writer: OnboardingWriter,
  ) {}

  async execute(input: RegisterBody): Promise<RegisterOutcome> {
    const at = this.clock.now();
    const credentials = await this.emailCredentials(input);
    return retryOnUniqueViolation(() => this.registerByEmail(input, credentials, at));
  }

  private async emailCredentials(input: RegisterBody): Promise<EmailCredentials> {
    const email = normalizeEmail(input.email ?? '');
    const password = input.password ?? '';
    if (!z.email().safeParse(email).success || password.length < productRules.passwordMinLength) {
      throw invalidAccount();
    }
    return { email, passwordHash: await this.hasher.hash(password) };
  }

  private registerByEmail(
    input: RegisterBody,
    credentials: EmailCredentials,
    at: Date,
  ): Promise<RegisterOutcome> {
    return this.database.transaction(async (tx) => {
      if (await this.users.findByEmail(tx, credentials.email)) {
        throw new ConflictError('email_taken', 'Email already registered');
      }
      const created = await this.users.create(tx, {
        id: newId(),
        email: credentials.email,
        name: input.nickname,
        provider: 'email',
        passwordHash: credentials.passwordHash,
        passwordChangedAt: at,
      });
      return this.finish(tx, await this.writer.apply(tx, created, input, at));
    });
  }

  private async finish(tx: Tx, outcome: OnboardingOutcome): Promise<RegisterOutcome> {
    const tokens = await this.sessions.issue(tx, outcome.user);
    const plan = await this.planTiers.tierOf(tx, outcome.user.id);
    return {
      ...tokens,
      careerId: outcome.careerId,
      firstTaskId: outcome.firstTaskId,
      user: toUser(outcome.user, plan),
    };
  }
}
