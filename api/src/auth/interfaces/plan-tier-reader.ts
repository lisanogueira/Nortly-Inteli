import type { Tx } from '../../database/tx';

export type PlanTier = 'free' | 'paid';

export interface PlanTierReader {
  tierOf(tx: Tx, userId: string): Promise<PlanTier>;
}

export const PLAN_TIER_READER = Symbol('PLAN_TIER_READER');
