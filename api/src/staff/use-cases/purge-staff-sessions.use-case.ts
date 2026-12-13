import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import {
  STAFF_SESSION_REPOSITORY,
  type StaffSessionRepository,
} from '../interfaces/staff-session.repository';

const millisecondsPerDay = 86_400_000;
const millisecondsPerMinute = 60_000;

@Injectable()
export class PurgeStaffSessionsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(STAFF_SESSION_REPOSITORY) private readonly sessions: StaffSessionRepository,
  ) {}

  execute(at: Date): Promise<number> {
    const endedBefore = new Date(
      at.getTime() - productRules.staffSessionRetentionDays * millisecondsPerDay,
    );
    const lastActivityBefore = new Date(
      endedBefore.getTime() - productRules.adminIdleMinutes * millisecondsPerMinute,
    );
    return this.database.transaction((tx) =>
      this.sessions.deleteEnded(tx, { endedBefore, lastActivityBefore }),
    );
  }
}
