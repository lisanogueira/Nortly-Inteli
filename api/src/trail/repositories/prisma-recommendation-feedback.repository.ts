import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type {
  RecommendationFeedbackRepository,
  RecommendationFeedbackState,
} from '../interfaces/recommendation-feedback.repository';

@Injectable()
export class PrismaRecommendationFeedbackRepository implements RecommendationFeedbackRepository {
  async setHelped(
    tx: Tx,
    recommendationId: string,
    userId: string,
    helped: boolean,
    at: Date,
  ): Promise<void> {
    await tx.recommendationFeedback.upsert({
      where: { recommendationId_userId: { recommendationId, userId } },
      create: { recommendationId, userId, helped, updatedAt: at },
      update: { helped, updatedAt: at },
    });
  }

  async markReported(tx: Tx, recommendationId: string, userId: string, at: Date): Promise<boolean> {
    const previous = await tx.recommendationFeedback.findUnique({
      where: { recommendationId_userId: { recommendationId, userId } },
      select: { reported: true },
    });
    await tx.recommendationFeedback.upsert({
      where: { recommendationId_userId: { recommendationId, userId } },
      create: { recommendationId, userId, reported: true, updatedAt: at },
      update: { reported: true, updatedAt: at },
    });
    return previous?.reported !== true;
  }

  find(
    tx: Tx,
    recommendationId: string,
    userId: string,
  ): Promise<RecommendationFeedbackState | null> {
    return tx.recommendationFeedback.findUnique({
      where: { recommendationId_userId: { recommendationId, userId } },
      select: { helped: true, reported: true },
    });
  }

  countHelped(tx: Tx, recommendationId: string): Promise<number> {
    return tx.recommendationFeedback.count({ where: { recommendationId, helped: true } });
  }
}
