import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { Moderation } from '../../community';
import { DatabaseService } from '../../database/database.service';
import { AccountOverview } from '../account-overview';
import type { AccountInfo } from '../dtos/account.dto';

@Injectable()
export class UnblockPersonUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(AccountOverview) private readonly overview: AccountOverview,
  ) {}

  execute(userId: string, personId: string): Promise<AccountInfo> {
    return this.database.transaction(async (tx) => {
      if (!(await this.moderation.unblock(tx, userId, personId))) {
        throw new NotFoundError('The person was not blocked');
      }
      return this.overview.of(tx, userId);
    });
  }
}
