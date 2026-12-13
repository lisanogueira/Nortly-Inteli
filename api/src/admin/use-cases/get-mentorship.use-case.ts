import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { MentorshipDetail } from '../dtos/admin-mentorship.dto';
import { MentorshipDetails } from '../mentorship-details';

@Injectable()
export class GetMentorshipDetailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorshipDetails) private readonly details: Pick<MentorshipDetails, 'load'>,
  ) {}

  execute(userId: string): Promise<MentorshipDetail> {
    return this.database.transaction((tx) => this.details.load(tx, userId, this.clock.now()));
  }
}
