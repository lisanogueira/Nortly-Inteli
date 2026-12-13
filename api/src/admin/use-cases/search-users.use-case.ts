import { Inject, Injectable } from '@nestjs/common';
import { UserDirectory } from '../../auth';
import { PlanTiers } from '../../billing';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { userItemView } from '../domain/user-views';
import type { AdminUserList, UserListQuery } from '../dtos/admin-user.dto';

@Injectable()
export class SearchUsersUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(UserDirectory) private readonly directory: Pick<UserDirectory, 'search'>,
    @Inject(PlanTiers) private readonly plans: Pick<PlanTiers, 'tierOf'>,
  ) {}

  execute(query: UserListQuery): Promise<AdminUserList> {
    return this.database.transaction(async (tx) => {
      const page = await this.directory.search(
        tx,
        {
          prefix: query.q ?? null,
          status: query.status ?? null,
          cursor: query.cursor ?? null,
          limit: query.limit,
        },
        this.clock.now(),
      );
      const items: AdminUserList['items'] = [];
      for (const entry of page.items) {
        items.push(userItemView(entry, await this.plans.tierOf(tx, entry.id)));
      }
      return { items, nextCursor: page.nextCursor };
    });
  }
}
