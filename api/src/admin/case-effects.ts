import { Inject, Injectable } from '@nestjs/common';
import { ContentRemoval } from '../community';
import type { Tx } from '../database/tx';
import type { CaseRecord } from '../moderation';
import { RecommendationModeration } from '../trail';

@Injectable()
export class CaseEffects {
  constructor(
    @Inject(ContentRemoval) private readonly content: Pick<ContentRemoval, 'remove' | 'restore'>,
    @Inject(RecommendationModeration)
    private readonly recommendations: Pick<RecommendationModeration, 'hide' | 'restore'>,
  ) {}

  removeTarget(
    tx: Tx,
    target: Pick<CaseRecord, 'targetType' | 'targetId'>,
    at: Date,
  ): Promise<boolean> {
    if (target.targetType === 'recommendation') {
      return this.recommendations.hide(tx, target.targetId, at);
    }
    if (target.targetType === 'member') return Promise.resolve(false);
    return this.content.remove(tx, { type: target.targetType, id: target.targetId }, at);
  }

  restoreTarget(tx: Tx, target: Pick<CaseRecord, 'targetType' | 'targetId'>): Promise<boolean> {
    if (target.targetType === 'recommendation') {
      return this.recommendations.restore(tx, target.targetId);
    }
    if (target.targetType === 'member') return Promise.resolve(false);
    return this.content.restore(tx, { type: target.targetType, id: target.targetId });
  }
}
