import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { MentorTrailDetail } from '../dtos/admin-mentor-trail.dto';
import { MentorTrailDetails } from '../mentor-trail-details';

@Injectable()
export class GetMentorTrailDetailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorTrailDetails) private readonly details: Pick<MentorTrailDetails, 'load'>,
  ) {}

  execute(trailId: string): Promise<MentorTrailDetail> {
    return this.database.transaction((tx) => this.details.load(tx, trailId, this.clock.now()));
  }
}
