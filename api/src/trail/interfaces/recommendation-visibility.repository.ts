import type { Tx } from '../../database/tx';

export interface RecommendationVisibilityRepository {
  hide(tx: Tx, recommendationId: string, at: Date): Promise<boolean>;
  restore(tx: Tx, recommendationId: string): Promise<boolean>;
}

export const RECOMMENDATION_VISIBILITY_REPOSITORY = Symbol('RECOMMENDATION_VISIBILITY_REPOSITORY');
