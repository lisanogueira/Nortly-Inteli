import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { MentorshipReviews, retryDate, reviewDeadline } from '../mentorship';
import { STAFF_MEMBER_REPOSITORY, type StaffMemberRepository } from '../staff';
import { mentorshipDetailView, type MentorshipDetailView } from './domain/mentorship-detail-view';

@Injectable()
export class MentorshipDetails {
  constructor(
    @Inject(MentorshipReviews) private readonly reviews: Pick<MentorshipReviews, 'detail'>,
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
  ) {}

  async load(tx: Tx, userId: string, now: Date): Promise<MentorshipDetailView> {
    const { candidate, applications, decisions } = await this.reviews.detail(tx, userId);
    const actorIds = [...new Set(decisions.map((decision) => decision.actorId))];
    const members = await this.members.findByIds(tx, actorIds);
    return mentorshipDetailView(
      {
        candidate,
        dueAt: candidate.status === 'pending' ? reviewDeadline(candidate.submittedAt) : null,
        retryAvailableAt: retryDate(candidate, productRules.mentorRetryDays),
        applications,
        decisions,
        actorNames: new Map(members.map((member) => [member.id, member.name])),
      },
      now,
      productRules.adminUndoMinutes,
    );
  }
}
