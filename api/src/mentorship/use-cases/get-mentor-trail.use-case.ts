import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { mentorTrailView } from '../domain/mentor-trail-view';
import type { MentorTrailState } from '../dtos/mentorship.dto';
import {
  MENTOR_TRAIL_DECISION_REPOSITORY,
  type MentorTrailDecisionRepository,
} from '../interfaces/mentor-trail-decision.repository';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRepository,
} from '../interfaces/mentor-trail.repository';

@Injectable()
export class GetMentorTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
    @Inject(MENTOR_TRAIL_DECISION_REPOSITORY)
    private readonly decisions: MentorTrailDecisionRepository,
  ) {}

  execute(userId: string): Promise<MentorTrailState> {
    return this.database.transaction(async (tx) => {
      const trail = await this.trails.latestOf(tx, userId);
      if (trail?.status !== 'adjust' && trail?.status !== 'refused') return mentorTrailView(trail);
      const history = await this.decisions.listFor(tx, trail.id);
      const decided = history.find((decision) => decision.decision === trail.status);
      return mentorTrailView(trail, decided?.message ?? null);
    });
  }
}
