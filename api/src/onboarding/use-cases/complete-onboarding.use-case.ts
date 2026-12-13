import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../../auth';
import { ConflictError, UnauthorizedError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { retryOnUniqueViolation } from '../../database/retry-unique-violation';
import type { OnboardingAnswers } from '../domain/onboarding-answers';
import type { CompleteOnboardingResult } from '../dtos/onboarding.dto';
import { OnboardingWriter } from '../onboarding-writer';

@Injectable()
export class CompleteOnboardingUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(OnboardingWriter) private readonly writer: OnboardingWriter,
  ) {}

  execute(userId: string, answers: OnboardingAnswers): Promise<CompleteOnboardingResult> {
    const at = this.clock.now();
    return retryOnUniqueViolation(() =>
      this.database.transaction(async (tx) => {
        const user = await this.users.findById(tx, userId);
        if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
        if (user.onboardingCompletedAt) {
          throw new ConflictError('onboarding_completed', 'Onboarding already completed');
        }
        const { careerId, firstTaskId } = await this.writer.apply(tx, user, answers, at);
        return { careerId, firstTaskId };
      }),
    );
  }
}
