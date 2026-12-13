export type CachedAccessState =
  | { status: 'open' }
  | { status: 'closed' }
  | { status: 'banned' }
  | { status: 'suspended'; until: Date };

export interface CachedAccessSnapshot {
  state: CachedAccessState;
  passwordChangedAt: Date | null;
}

export interface CachedAccess {
  snapshot: CachedAccessSnapshot;
  expiresAt: number;
}

export interface AccessStateStore {
  get(userId: string): CachedAccess | undefined;
  set(userId: string, entry: CachedAccess): void;
  delete(userId: string): void;
}

export const ACCESS_STATE_STORE = Symbol('ACCESS_STATE_STORE');
