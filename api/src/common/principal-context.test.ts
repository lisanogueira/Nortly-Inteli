import { AsyncLocalStorage } from 'node:async_hooks';
import { ClsService } from 'nestjs-cls';
import { findPrincipal, getPrincipal, setPrincipal } from './principal-context';

const principal = { userId: 'user-1', role: 'user' as const };

it('reads back the stored principal', () => {
  const cls = new ClsService(new AsyncLocalStorage());
  cls.run(() => {
    setPrincipal(cls, principal);
    expect(getPrincipal(cls)).toEqual(principal);
  });
});

it('throws unauthenticated when no principal is stored', () => {
  const cls = new ClsService(new AsyncLocalStorage());
  cls.run(() => {
    expect(() => getPrincipal(cls)).toThrow(expect.objectContaining({ code: 'unauthenticated' }));
  });
});

it('finds nothing outside a request context', () => {
  expect(findPrincipal(new ClsService(new AsyncLocalStorage()))).toBeNull();
});
