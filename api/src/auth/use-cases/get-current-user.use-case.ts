import { Inject, Injectable } from '@nestjs/common';
import { UnauthorizedError } from '../../common/app-error';
import type { Principal } from '../../common/principal';
import { DatabaseService } from '../../database/database.service';
import { toUser, type User } from '../domain/user-view';
import { PLAN_TIER_READER, type PlanTierReader } from '../interfaces/plan-tier-reader';
import { USER_REPOSITORY, type UserRepository } from '../interfaces/user.repository';

@Injectable()
export class GetCurrentUserUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PLAN_TIER_READER) private readonly planTiers: PlanTierReader,
  ) {}

  execute(principal: Principal): Promise<User> {
    return this.database.transaction(async (tx) => {
      const user = await this.users.findById(tx, principal.userId);
      if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
      return toUser(user, await this.planTiers.tierOf(tx, user.id));
    });
  }
}
