import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import {
  RECOMMENDATION_VISIBILITY_REPOSITORY,
  type RecommendationVisibilityRepository,
} from './interfaces/recommendation-visibility.repository';

@Injectable()
export class RecommendationModeration {
  constructor(
    @Inject(RECOMMENDATION_VISIBILITY_REPOSITORY)
    private readonly visibility: RecommendationVisibilityRepository,
  ) {}

  hide(tx: Tx, recommendationId: string, at: Date): Promise<boolean> {
    return this.visibility.hide(tx, recommendationId, at);
  }

  restore(tx: Tx, recommendationId: string): Promise<boolean> {
    return this.visibility.restore(tx, recommendationId);
  }
}
