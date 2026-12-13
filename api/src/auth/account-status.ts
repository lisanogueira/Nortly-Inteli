import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import { DatabaseService } from '../database/database.service';
import { AccountAccess } from './account-access';
import type { AccessSnapshot } from './domain/access-state';

@Injectable()
export class AccountStatus {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(AccountAccess) private readonly access: Pick<AccountAccess, 'snapshot'>,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  accessOf(userId: string): Promise<AccessSnapshot> {
    return this.database.transaction((tx) => this.access.snapshot(tx, userId, this.clock.now()));
  }
}
