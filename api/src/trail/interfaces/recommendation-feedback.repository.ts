import type { Tx } from '../../database/tx';

export interface RecommendationFeedbackState {
  helped: boolean;
  reported: boolean;
}

export interface RecommendationFeedbackRepository {
  setHelped(
    tx: Tx,
    recommendationId: string,
    userId: string,
    helped: boolean,
    at: Date,
  ): Promise<void>;
  markReported(tx: Tx, recommendationId: string, userId: string, at: Date): Promise<boolean>;
  find(
    tx: Tx,
    recommendationId: string,
    userId: string,
  ): Promise<RecommendationFeedbackState | null>;
  countHelped(tx: Tx, recommendationId: string): Promise<number>;
}

export const RECOMMENDATION_FEEDBACK_REPOSITORY = Symbol('RECOMMENDATION_FEEDBACK_REPOSITORY');
