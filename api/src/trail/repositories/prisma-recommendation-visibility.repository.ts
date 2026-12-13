import { Injectable } from '@nestjs/common';
import type { Tx } from '../../database/tx';
import type { RecommendationVisibilityRepository } from '../interfaces/recommendation-visibility.repository';

@Injectable()
export class PrismaRecommendationVisibilityRepository implements RecommendationVisibilityRepository {
  async hide(tx: Tx, recommendationId: string, at: Date): Promise<boolean> {
    const { count } = await tx.stageRecommendation.updateMany({
      where: { id: recommendationId, hiddenAt: null },
      data: { hiddenAt: at },
    });
    return count > 0;
  }

  async restore(tx: Tx, recommendationId: string): Promise<boolean> {
    const { count } = await tx.stageRecommendation.updateMany({
      where: { id: recommendationId, hiddenAt: { not: null } },
      data: { hiddenAt: null },
    });
    return count > 0;
  }
}
