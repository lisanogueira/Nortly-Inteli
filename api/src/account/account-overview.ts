import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../auth';
import { UnauthorizedError } from '../common/app-error';
import { Moderation } from '../community';
import type { Tx } from '../database/tx';
import { PublicProfiles } from '../profile';
import type { AccountView } from './domain/account-view';
import { SAVED_RESULTS_READER, type SavedResultsReader } from './interfaces/saved-results-reader';

@Injectable()
export class AccountOverview {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
    @Inject(SAVED_RESULTS_READER) private readonly savedResults: SavedResultsReader,
  ) {}

  async of(tx: Tx, userId: string): Promise<AccountView> {
    const user = await this.users.findById(tx, userId);
    if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
    const changedAt = await this.users.findPasswordChangedAt(tx, userId);
    const blockedIds = await this.moderation.blockedBy(tx, userId);
    const savedResults = await this.savedResults.counts(tx, userId);
    const identities = await this.publicProfiles.identities(tx, userId, blockedIds);
    return {
      name: user.name,
      email: user.email,
      phone: user.phone,
      provider: user.provider,
      passwordChangedAt: changedAt?.toISOString() ?? null,
      blocked: blockedIds.flatMap((id) => {
        const identity = identities.get(id);
        return identity ? [{ id, name: identity.name }] : [];
      }),
      savedResults,
    };
  }
}
