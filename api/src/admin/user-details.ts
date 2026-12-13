import { Inject, Injectable } from '@nestjs/common';
import { UserDirectory } from '../auth';
import { PlanTiers } from '../billing';
import { NotFoundError } from '../common/app-error';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { ModerationCases } from '../moderation';
import { userDetailView, type UserDetailView } from './domain/user-views';

@Injectable()
export class UserDetails {
  constructor(
    @Inject(UserDirectory) private readonly directory: Pick<UserDirectory, 'find'>,
    @Inject(PlanTiers) private readonly plans: Pick<PlanTiers, 'tierOf'>,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'byAuthor'>,
  ) {}

  async load(tx: Tx, userId: string, at: Date): Promise<UserDetailView> {
    const user = await this.directory.find(tx, userId, at);
    if (!user) throw new NotFoundError('User not found', 'user_not_found');
    const plan = await this.plans.tierOf(tx, userId);
    const cases = await this.cases.byAuthor(tx, userId);
    return userDetailView({ ...user, cases }, plan, productRules.accountPurgeDays);
  }
}
