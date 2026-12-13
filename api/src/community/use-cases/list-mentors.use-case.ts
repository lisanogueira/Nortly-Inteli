import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import type { MentorList } from '../dtos/people.dto';
import { MentorViews } from '../mentor-views';

@Injectable()
export class ListMentorsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MentorViews) private readonly views: MentorViews,
  ) {}

  execute(userId: string): Promise<MentorList> {
    return this.database.transaction(async (tx) => ({
      mentors: await this.views.list(tx, userId, this.clock.now()),
    }));
  }
}
