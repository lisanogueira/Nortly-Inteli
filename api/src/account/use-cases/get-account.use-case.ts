import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { AccountOverview } from '../account-overview';
import type { AccountInfo } from '../dtos/account.dto';

@Injectable()
export class GetAccountUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(AccountOverview) private readonly overview: AccountOverview,
  ) {}

  execute(userId: string): Promise<AccountInfo> {
    return this.database.transaction((tx) => this.overview.of(tx, userId));
  }
}
