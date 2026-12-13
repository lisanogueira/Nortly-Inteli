import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { AdminUserDetail } from '../dtos/admin-user.dto';
import { UserDetails } from '../user-details';

@Injectable()
export class GetAdminUserUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(UserDetails) private readonly details: Pick<UserDetails, 'load'>,
  ) {}

  execute(userId: string): Promise<AdminUserDetail> {
    return this.database.transaction((tx) => this.details.load(tx, userId, this.clock.now()));
  }
}
