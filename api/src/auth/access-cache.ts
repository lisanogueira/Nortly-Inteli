import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../common/clock';
import { productRules } from '../config/product-rules';
import { AccountStatus } from './account-status';
import type { AccessSnapshot } from './domain/access-state';
import {
  ACCESS_STATE_STORE,
  type AccessStateStore,
  type CachedAccess,
} from './interfaces/access-state-store';

@Injectable()
export class AccessCache {
  private readonly generations = new Map<string, number>();

  constructor(
    @Inject(AccountStatus) private readonly status: Pick<AccountStatus, 'accessOf'>,
    @Inject(ACCESS_STATE_STORE) private readonly store: AccessStateStore,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  async accessOf(userId: string): Promise<AccessSnapshot> {
    const now = this.clock.now().getTime();
    const cached = this.store.get(userId);
    if (cached && this.isFresh(cached, now)) return cached.snapshot;
    const generation = this.generationOf(userId);
    const snapshot = await this.status.accessOf(userId);
    if (generation === this.generationOf(userId)) {
      this.store.set(userId, { snapshot, expiresAt: now + productRules.accessCacheTtlMs });
    }
    return snapshot;
  }

  invalidate(userId: string): void {
    this.generations.set(userId, this.generationOf(userId) + 1);
    this.store.delete(userId);
  }

  private generationOf(userId: string): number {
    return this.generations.get(userId) ?? 0;
  }

  private isFresh(entry: CachedAccess, now: number): boolean {
    if (entry.expiresAt <= now) return false;
    return !(
      entry.snapshot.state.status === 'suspended' && entry.snapshot.state.until.getTime() <= now
    );
  }
}
