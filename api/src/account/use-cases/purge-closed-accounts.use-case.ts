import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../../auth';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';

const millisecondsPerDay = 86_400_000;

@Injectable()
export class PurgeClosedAccountsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
  ) {}

  execute(at: Date): Promise<number> {
    const cutoff = new Date(at.getTime() - productRules.accountPurgeDays * millisecondsPerDay);
    return this.database.transaction((tx) => this.users.deleteClosedBefore(tx, cutoff));
  }
}
