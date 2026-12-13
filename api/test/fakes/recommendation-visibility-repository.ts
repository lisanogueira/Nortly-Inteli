import type { RecommendationVisibilityRepository } from '../../src/trail/interfaces/recommendation-visibility.repository';

export class FakeRecommendationVisibilityRepository implements RecommendationVisibilityRepository {
  readonly hidden = new Map<string, Date>();
  readonly known = new Set<string>();

  hide(_tx: unknown, recommendationId: string, at: Date): Promise<boolean> {
    if (!this.known.has(recommendationId) || this.hidden.has(recommendationId)) {
      return Promise.resolve(false);
    }
    this.hidden.set(recommendationId, at);
    return Promise.resolve(true);
  }

  restore(_tx: unknown, recommendationId: string): Promise<boolean> {
    return Promise.resolve(this.hidden.delete(recommendationId));
  }
}
