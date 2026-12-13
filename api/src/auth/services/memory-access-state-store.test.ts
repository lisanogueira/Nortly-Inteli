import { productRules } from '../../config/product-rules';
import { MemoryAccessStateStore } from './memory-access-state-store';

const entry = {
  snapshot: { state: { status: 'open' as const }, passwordChangedAt: null },
  expiresAt: 1,
};

it('stores, reads and deletes an entry', () => {
  const store = new MemoryAccessStateStore();
  store.set('user-1', entry);
  expect(store.get('user-1')).toEqual(entry);
  store.delete('user-1');
  expect(store.get('user-1')).toBeUndefined();
});

it('drops the oldest entry past the cap', () => {
  const store = new MemoryAccessStateStore();
  for (let index = 0; index <= productRules.accessCacheMaxEntries; index += 1) {
    store.set(`user-${index}`, entry);
  }
  expect(store.get('user-0')).toBeUndefined();
  expect(store.get('user-1')).toEqual(entry);
  expect(store.get(`user-${productRules.accessCacheMaxEntries}`)).toEqual(entry);
});

it('keeps a refreshed entry as the newest', () => {
  const store = new MemoryAccessStateStore();
  store.set('user-0', entry);
  for (let index = 1; index < productRules.accessCacheMaxEntries; index += 1) {
    store.set(`user-${index}`, entry);
  }
  store.set('user-0', entry);
  store.set('extra', entry);
  expect(store.get('user-0')).toEqual(entry);
  expect(store.get('user-1')).toBeUndefined();
});
