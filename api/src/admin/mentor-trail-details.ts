import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../config/product-rules';
import { CatalogDrafts } from '../content';
import type { Tx } from '../database/tx';
import { MentorTrailReviews } from '../mentorship';
import { STAFF_MEMBER_REPOSITORY, type StaffMemberRepository } from '../staff';
import { mentorTrailDetailView, type MentorTrailDetailView } from './domain/mentor-trail-views';

@Injectable()
export class MentorTrailDetails {
  constructor(
    @Inject(MentorTrailReviews) private readonly reviews: Pick<MentorTrailReviews, 'detail'>,
    @Inject(CatalogDrafts) private readonly drafts: Pick<CatalogDrafts, 'findByTrail'>,
    @Inject(STAFF_MEMBER_REPOSITORY)
    private readonly members: Pick<StaffMemberRepository, 'findByIds'>,
  ) {}

  async load(tx: Tx, trailId: string, now: Date): Promise<MentorTrailDetailView> {
    const { candidate, previous, decisions, superseded } = await this.reviews.detail(tx, trailId);
    const actorIds = [...new Set(decisions.map((decision) => decision.actorId))];
    const converted = await this.drafts.findByTrail(tx, trailId);
    const members = await this.members.findByIds(tx, actorIds);
    return mentorTrailDetailView(
      {
        trail: candidate,
        previous,
        decisions,
        actorNames: new Map(members.map((member) => [member.id, member.name])),
        draftId: converted?.id ?? null,
        undoBlocked: superseded || converted !== null,
      },
      now,
      productRules.adminUndoMinutes,
    );
  }
}
