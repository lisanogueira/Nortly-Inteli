import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { ModerationCases, type CaseReason } from '../../moderation';
import {
  RECOMMENDATION_FEEDBACK_REPOSITORY,
  type RecommendationFeedbackRepository,
} from '../interfaces/recommendation-feedback.repository';
import { requireStageRecommendation } from '../stage-recommendation';
import { Trails } from '../trails';

@Injectable()
export class ReportRecommendationUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(RECOMMENDATION_FEEDBACK_REPOSITORY)
    private readonly feedback: RecommendationFeedbackRepository,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'open'>,
  ) {}

  execute(userId: string, stageId: string, reason: CaseReason = 'other'): Promise<void> {
    return this.database.transaction(async (tx) => {
      const recommendation = await requireStageRecommendation(
        tx,
        this.trails,
        this.content,
        userId,
        stageId,
      );
      const at = this.clock.now();
      const first = await this.feedback.markReported(tx, recommendation.id, userId, at);
      if (!first) return;
      await this.cases.open(
        tx,
        {
          target: { type: 'recommendation', id: recommendation.id },
          authorId: recommendation.mentorId,
          reason,
          evidence: {
            excerpt: recommendation.quote,
            createdAt: null,
            authorName: recommendation.mentorName,
            context: recommendation.materialTitle,
          },
        },
        at,
      );
    });
  }
}
