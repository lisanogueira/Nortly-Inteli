import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { MentorshipReviews, reviewDeadline } from '../../mentorship';
import { mentorshipListItemView } from '../domain/mentorship-views';
import type { MentorshipList, MentorshipListQuery } from '../dtos/admin-mentorship.dto';

@Injectable()
export class ListMentorshipsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(MentorshipReviews) private readonly reviews: Pick<MentorshipReviews, 'list'>,
  ) {}

  async execute(query: MentorshipListQuery): Promise<MentorshipList> {
    const page = await this.database.transaction((tx) =>
      this.reviews.list(tx, {
        status: query.status ?? null,
        search: query.q ?? null,
        cursor: query.cursor ?? null,
        limit: query.limit,
      }),
    );
    const items = page.items.map((candidate) =>
      mentorshipListItemView(candidate, reviewDeadline(candidate.submittedAt)),
    );
    return { items, nextCursor: page.nextCursor };
  }
}
