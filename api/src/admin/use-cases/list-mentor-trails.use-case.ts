import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MentorTrailReviews } from '../../mentorship';
import { mentorTrailListItemView } from '../domain/mentor-trail-views';
import type { MentorTrailList, MentorTrailListQuery } from '../dtos/admin-mentor-trail.dto';

@Injectable()
export class ListMentorTrailsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MentorTrailReviews) private readonly reviews: Pick<MentorTrailReviews, 'list'>,
  ) {}

  async execute(query: MentorTrailListQuery): Promise<MentorTrailList> {
    const page = await this.database.transaction((tx) =>
      this.reviews.list(tx, {
        status: query.status ?? null,
        mentorId: query.mentorId ?? null,
        careerId: query.careerId ?? null,
        cursor: query.cursor ?? null,
        limit: query.limit,
      }),
    );
    return { items: page.items.map(mentorTrailListItemView), nextCursor: page.nextCursor };
  }
}
