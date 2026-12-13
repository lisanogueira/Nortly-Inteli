import type {
  RecommendationFeedbackRepository,
  RecommendationFeedbackState,
} from '../../src/trail/interfaces/recommendation-feedback.repository';

export class FakeRecommendationFeedbackRepository implements RecommendationFeedbackRepository {
  readonly rows = new Map<string, RecommendationFeedbackState>();

  private key(recommendationId: string, userId: string): string {
    return `${recommendationId}:${userId}`;
  }

  setHelped(
    _tx: unknown,
    recommendationId: string,
    userId: string,
    helped: boolean,
  ): Promise<void> {
    const key = this.key(recommendationId, userId);
    this.rows.set(key, { helped, reported: this.rows.get(key)?.reported ?? false });
    return Promise.resolve();
  }

  markReported(_tx: unknown, recommendationId: string, userId: string): Promise<boolean> {
    const key = this.key(recommendationId, userId);
    const first = this.rows.get(key)?.reported !== true;
    this.rows.set(key, { helped: this.rows.get(key)?.helped ?? false, reported: true });
    return Promise.resolve(first);
  }

  find(
    _tx: unknown,
    recommendationId: string,
    userId: string,
  ): Promise<RecommendationFeedbackState | null> {
    return Promise.resolve(this.rows.get(this.key(recommendationId, userId)) ?? null);
  }

  countHelped(_tx: unknown, recommendationId: string): Promise<number> {
    const prefix = `${recommendationId}:`;
    const count = [...this.rows.entries()].filter(
      ([key, state]) => key.startsWith(prefix) && state.helped,
    ).length;
    return Promise.resolve(count);
  }
}
