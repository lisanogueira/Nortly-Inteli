import { NotFoundError } from '../common/app-error';
import type { ContentRepository, StageRecommendationContent } from '../content';
import type { Tx } from '../database/tx';
import type { Trails } from './trails';

export async function requireStageRecommendation(
  tx: Tx,
  trails: Trails,
  content: ContentRepository,
  userId: string,
  stageId: string,
): Promise<StageRecommendationContent> {
  const { career } = await trails.require(tx, userId);
  if (!career.stages.some((stage) => stage.id === stageId)) {
    throw new NotFoundError('Stage not found', 'stage_not_found');
  }
  const { recommendation } = await content.findStageResources(tx, stageId);
  if (!recommendation)
    throw new NotFoundError('Recommendation not found', 'recommendation_not_found');
  return recommendation;
}
