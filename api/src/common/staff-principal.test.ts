import { AsyncLocalStorage } from 'node:async_hooks';
import { ClsService } from 'nestjs-cls';
import { findStaffPrincipal, getStaffPrincipal, setStaffPrincipal } from './staff-principal';

const principal = {
  memberId: 'member-1',
  role: 'reviewer',
  sessionId: 'session-1',
  stage: 'active',
} as const;

it('stores and reads the staff principal in the request context', async () => {
  const cls = new ClsService(new AsyncLocalStorage());
  await cls.run(() => {
    expect(findStaffPrincipal(cls)).toBeNull();
    setStaffPrincipal(cls, principal);
    expect(getStaffPrincipal(cls)).toEqual(principal);
    return Promise.resolve();
  });
});

it('requires an admin session outside a staff route', () => {
  const cls = new ClsService(new AsyncLocalStorage());
  expect(findStaffPrincipal(cls)).toBeNull();
  expect(() => getStaffPrincipal(cls)).toThrow(
    expect.objectContaining({ status: 401, code: 'admin_session_expired' }),
  );
});

it('ignores a malformed value', async () => {
  const cls = new ClsService(new AsyncLocalStorage());
  await cls.run(() => {
    cls.set('staff', { memberId: 'member-1', role: 'admin' });
    expect(findStaffPrincipal(cls)).toBeNull();
    return Promise.resolve();
  });
});
