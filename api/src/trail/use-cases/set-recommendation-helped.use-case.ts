import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import {
  RECOMMENDATION_FEEDBACK_REPOSITORY,
  type RecommendationFeedbackRepository,
} from '../interfaces/recommendation-feedback.repository';
import { requireStageRecommendation } from '../stage-recommendation';
import { Trails } from '../trails';

@Injectable()
export class SetRecommendationHelpedUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(RECOMMENDATION_FEEDBACK_REPOSITORY)
    private readonly feedback: RecommendationFeedbackRepository,
  ) {}

  execute(userId: string, stageId: string, helped: boolean): Promise<void> {
    return this.database.transaction(async (tx) => {
      const recommendation = await requireStageRecommendation(
        tx,
        this.trails,
        this.content,
        userId,
        stageId,
      );
      await this.feedback.setHelped(tx, recommendation.id, userId, helped, this.clock.now());
    });
  }
}
