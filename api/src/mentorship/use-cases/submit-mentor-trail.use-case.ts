import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, ForbiddenError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { mentorTrailView } from '../domain/mentor-trail-view';
import type { MentorTrailState, TrailBody } from '../dtos/mentorship.dto';
import {
  MENTOR_TRAIL_REPOSITORY,
  type MentorTrailRepository,
} from '../interfaces/mentor-trail.repository';
import {
  MENTORSHIP_REPOSITORY,
  type MentorshipRepository,
} from '../interfaces/mentorship.repository';

@Injectable()
export class SubmitMentorTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(MENTORSHIP_REPOSITORY) private readonly mentorships: MentorshipRepository,
    @Inject(MENTOR_TRAIL_REPOSITORY) private readonly trails: MentorTrailRepository,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(userId: string, input: TrailBody): Promise<MentorTrailState> {
    return this.database.transaction(async (tx) => {
      const verified = await this.mentorships.verifiedAmong(tx, [userId]);
      if (!verified.has(userId)) {
        throw new ForbiddenError('not_verified', 'Only verified mentors can submit a trail');
      }
      const careers = await this.content.listCareers(tx);
      if (!careers.some((career) => career.published && career.id === input.career)) {
        throw new UnprocessableError('invalid_trail', 'Unknown or unpublished career');
      }
      await this.trails.lockMentor(tx, userId);
      const latest = await this.trails.latestOf(tx, userId);
      if (latest?.status === 'review') {
        throw new ConflictError('trail_in_review', 'A trail is already in review');
      }
      const created = await this.trails.create(tx, {
        id: newId(),
        mentorId: userId,
        name: input.name,
        careerId: input.career,
        steps: input.steps,
        submittedAt: this.clock.now(),
      });
      return mentorTrailView(created);
    });
  }
}
