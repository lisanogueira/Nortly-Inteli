import { Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import type { AccessStateStore, CachedAccess } from '../interfaces/access-state-store';

@Injectable()
export class MemoryAccessStateStore implements AccessStateStore {
  private readonly entries = new Map<string, CachedAccess>();

  get(userId: string): CachedAccess | undefined {
    return this.entries.get(userId);
  }

  set(userId: string, entry: CachedAccess): void {
    this.entries.delete(userId);
    this.entries.set(userId, entry);
    if (this.entries.size <= productRules.accessCacheMaxEntries) return;
    const oldest = this.entries.keys().next();
    if (!oldest.done) this.entries.delete(oldest.value);
  }

  delete(userId: string): void {
    this.entries.delete(userId);
  }
}
