import type { PlanTierReader } from '../../src/auth/interfaces/plan-tier-reader';

export class FakePlanTierReader implements PlanTierReader {
  tier: 'free' | 'paid' = 'free';

  tierOf(): Promise<'free' | 'paid'> {
    return Promise.resolve(this.tier);
  }
}
