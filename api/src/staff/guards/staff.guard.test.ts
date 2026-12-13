import { AsyncLocalStorage } from 'node:async_hooks';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { ClsService } from 'nestjs-cls';
import { findStaffPrincipal, type StaffPrincipal } from '../../common/staff-principal';
import { Staff } from '../../common/staff.decorator';
import type { StaffAccessRequest } from '../staff-access';
import { StaffGuard } from './staff.guard';

class Routes {
  readonly label = 'routes';
}

const plainRoute = (): void => undefined;
const staffRoute = (): void => undefined;
Staff('catalog.edit', { recentMfa: true })(staffRoute);

const principal: StaffPrincipal = {
  memberId: 'member-1',
  role: 'founder',
  sessionId: 'session-1',
  stage: 'active',
};

interface FakeRequest {
  cookies: Record<string, string>;
  headers: Record<string, string | string[]>;
  method: string;
}

function context(handler: () => void, request: FakeRequest) {
  return new ExecutionContextHost([request, {}], Routes, handler);
}

function setup() {
  const cls = new ClsService(new AsyncLocalStorage());
  const calls: StaffAccessRequest[] = [];
  const access = {
    authorize: (input: StaffAccessRequest) => {
      calls.push(input);
      return Promise.resolve(principal);
    },
  };
  const guard = new StaffGuard(new Reflector(), cls, access);
  return { guard, cls, calls };
}

it('ignores routes without @Staff', async () => {
  const { guard, cls, calls } = setup();
  await cls.run(async () => {
    const request = { cookies: {}, headers: {}, method: 'GET' };
    await expect(guard.canActivate(context(plainRoute, request))).resolves.toBe(true);
    expect(calls).toHaveLength(0);
    expect(findStaffPrincipal(cls)).toBeNull();
  });
});

it('authorizes a @Staff route from the cookie and headers and stores the principal', async () => {
  const { guard, cls, calls } = setup();
  await cls.run(async () => {
    const request = {
      cookies: { nortly_admin_session: 'token-1' },
      headers: {
        origin: 'http://127.0.0.1:5181',
        'x-admin-csrf': ['csrf-1', 'csrf-2'],
        'x-admin-activity': '1',
      },
      method: 'POST',
    };
    await expect(guard.canActivate(context(staffRoute, request))).resolves.toBe(true);
    expect(calls).toEqual([
      {
        token: 'token-1',
        method: 'POST',
        origin: 'http://127.0.0.1:5181',
        csrfToken: 'csrf-1',
        humanActivity: true,
        requirement: { capability: 'catalog.edit', recentMfa: true, stage: 'active' },
      },
    ]);
    expect(findStaffPrincipal(cls)).toEqual(principal);
  });
});

it('treats any other activity header value as automatic', async () => {
  const { guard, cls, calls } = setup();
  await cls.run(async () => {
    const request = { cookies: {}, headers: { 'x-admin-activity': 'true' }, method: 'GET' };
    await guard.canActivate(context(staffRoute, request));
    expect(calls[0]).toMatchObject({ token: undefined, humanActivity: false, origin: undefined });
  });
});
