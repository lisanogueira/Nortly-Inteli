import { FakeClock } from '../../test/fakes/clock';
import { AccessCache } from './access-cache';
import type { AccessSnapshot } from './domain/access-state';
import { MemoryAccessStateStore } from './services/memory-access-state-store';

const start = new Date('2026-10-27T12:00:00.000Z');

function build() {
  const clock = new FakeClock(start);
  const current: { snapshot: AccessSnapshot } = {
    snapshot: { state: { status: 'open' }, passwordChangedAt: null },
  };
  const reads: string[] = [];
  const status = {
    accessOf: (userId: string) => {
      reads.push(userId);
      return Promise.resolve(current.snapshot);
    },
  };
  const cache = new AccessCache(status, new MemoryAccessStateStore(), clock);
  return { cache, clock, current, reads };
}

it('reads the status once within 30 seconds', async () => {
  const { cache, clock, reads } = build();
  await cache.accessOf('user-1');
  clock.advance(29_999);
  await cache.accessOf('user-1');
  expect(reads).toHaveLength(1);
});

it('reads again after 30 seconds', async () => {
  const { cache, clock, reads } = build();
  await cache.accessOf('user-1');
  clock.advance(30_000);
  await cache.accessOf('user-1');
  expect(reads).toHaveLength(2);
});

it('reads again after invalidate', async () => {
  const { cache, reads } = build();
  await cache.accessOf('user-1');
  cache.invalidate('user-1');
  await cache.accessOf('user-1');
  expect(reads).toHaveLength(2);
});

it('keeps one entry per user', async () => {
  const { cache, reads } = build();
  await cache.accessOf('user-1');
  await cache.accessOf('user-2');
  await cache.accessOf('user-1');
  expect(reads).toEqual(['user-1', 'user-2']);
});

it('does not serve a suspension past its end date', async () => {
  const { cache, clock, current } = build();
  current.snapshot = {
    state: { status: 'suspended', until: new Date(start.getTime() + 10_000) },
    passwordChangedAt: null,
  };
  await expect(cache.accessOf('user-1')).resolves.toMatchObject({ state: { status: 'suspended' } });
  clock.advance(10_000);
  current.snapshot = { state: { status: 'open' }, passwordChangedAt: null };
  await expect(cache.accessOf('user-1')).resolves.toEqual({
    state: { status: 'open' },
    passwordChangedAt: null,
  });
});

it('serves a suspension that has not ended from the cache', async () => {
  const { cache, clock, current, reads } = build();
  current.snapshot = {
    state: { status: 'suspended', until: new Date(start.getTime() + 60_000) },
    passwordChangedAt: null,
  };
  await cache.accessOf('user-1');
  clock.advance(9_000);
  current.snapshot = { state: { status: 'open' }, passwordChangedAt: null };
  await expect(cache.accessOf('user-1')).resolves.toMatchObject({ state: { status: 'suspended' } });
  expect(reads).toHaveLength(1);
});

it('does not cache a read that was in flight when invalidate ran', async () => {
  const clock = new FakeClock(start);
  const stale: AccessSnapshot = { state: { status: 'open' }, passwordChangedAt: null };
  const fresh: AccessSnapshot = { state: { status: 'banned' }, passwordChangedAt: null };
  let release: (snapshot: AccessSnapshot) => void = () => undefined;
  const pending = new Promise<AccessSnapshot>((resolve) => {
    release = resolve;
  });
  const reads: AccessSnapshot[] = [fresh];
  let calls = 0;
  const status = {
    accessOf: () => {
      calls += 1;
      return calls === 1 ? pending : Promise.resolve(reads.shift() ?? fresh);
    },
  };
  const cache = new AccessCache(status, new MemoryAccessStateStore(), clock);
  const inFlight = cache.accessOf('user-1');
  cache.invalidate('user-1');
  release(stale);
  await inFlight;
  expect(await cache.accessOf('user-1')).toBe(fresh);
  expect(calls).toBe(2);
});
