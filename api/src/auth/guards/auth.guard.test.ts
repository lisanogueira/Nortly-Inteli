import { AsyncLocalStorage } from 'node:async_hooks';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { ClsService } from 'nestjs-cls';
import { FakeTokenSigner } from '../../../test/fakes/token-signer';
import { findPrincipal } from '../../common/principal-context';
import { Public } from '../../common/public.decorator';
import { Staff } from '../../common/staff.decorator';
import type { AccessSnapshot } from '../domain/access-state';
import { AuthGuard } from './auth.guard';

class Routes {
  readonly label = 'routes';
}

const openRoute = (): void => undefined;
const closedRoute = (): void => undefined;
Public()(openRoute);
const staffRoute = (): void => undefined;
Staff('overview.read')(staffRoute);

function context(handler: () => void, cookies: Record<string, string> = {}) {
  return new ExecutionContextHost([{ cookies }, {}], Routes, handler);
}

async function setup() {
  const signer = new FakeTokenSigner();
  const cls = new ClsService(new AsyncLocalStorage());
  const account: { snapshot: AccessSnapshot } = {
    snapshot: { state: { status: 'open' }, passwordChangedAt: null },
  };
  const status = { accessOf: () => Promise.resolve(account.snapshot) };
  const guard = new AuthGuard(new Reflector(), cls, signer, status);
  const token = await signer.sign(
    { sub: 'user-1', role: 'admin' },
    900,
    new Date('2026-10-26T12:00:00Z'),
  );
  return { guard, cls, token, account };
}

it('rejects a private route without a cookie', async () => {
  const { guard, cls } = await setup();
  await cls.run(async () => {
    await expect(guard.canActivate(context(closedRoute))).rejects.toMatchObject({
      status: 401,
      code: 'unauthenticated',
    });
  });
});

it('rejects a private route with an invalid token', async () => {
  const { guard, cls } = await setup();
  await cls.run(async () => {
    await expect(
      guard.canActivate(context(closedRoute, { nortly_access: 'forged' })),
    ).rejects.toMatchObject({ code: 'unauthenticated' });
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('stores the principal for a valid token', async () => {
  const { guard, cls, token } = await setup();
  await cls.run(async () => {
    await expect(guard.canActivate(context(closedRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
    expect(findPrincipal(cls)).toEqual({ userId: 'user-1', role: 'admin' });
  });
});

it('lets a public route through without a token', async () => {
  const { guard, cls } = await setup();
  await cls.run(async () => {
    await expect(guard.canActivate(context(openRoute))).resolves.toBe(true);
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('still populates the principal on a public route', async () => {
  const { guard, cls, token } = await setup();
  await cls.run(async () => {
    await guard.canActivate(context(openRoute, { nortly_access: token }));
    expect(findPrincipal(cls)).toMatchObject({ userId: 'user-1' });
  });
});

it('rejects a private route when the account was closed', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = { state: { status: 'closed' }, passwordChangedAt: null };
  await cls.run(async () => {
    await expect(
      guard.canActivate(context(closedRoute, { nortly_access: token })),
    ).rejects.toMatchObject({ status: 401, code: 'unauthenticated' });
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('treats a closed account as anonymous on a public route', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = { state: { status: 'closed' }, passwordChangedAt: null };
  await cls.run(async () => {
    await expect(guard.canActivate(context(openRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('passes staff routes through without a student principal', async () => {
  const { guard, cls, token } = await setup();
  await cls.run(async () => {
    await expect(guard.canActivate(context(staffRoute))).resolves.toBe(true);
    await expect(guard.canActivate(context(staffRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('answers 403 account_suspended with the end date on a private route', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = {
    state: { status: 'suspended', until: new Date('2026-11-02T15:00:00Z') },
    passwordChangedAt: null,
  };
  await cls.run(async () => {
    await expect(
      guard.canActivate(context(closedRoute, { nortly_access: token })),
    ).rejects.toMatchObject({
      status: 403,
      code: 'account_suspended',
      details: { until: '2026-11-02T15:00:00.000Z' },
    });
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('answers 403 account_banned on a private route', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = { state: { status: 'banned' }, passwordChangedAt: null };
  await cls.run(async () => {
    await expect(
      guard.canActivate(context(closedRoute, { nortly_access: token })),
    ).rejects.toMatchObject({ status: 403, code: 'account_banned' });
  });
});

it('treats a suspended account as anonymous on a public route', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = { state: { status: 'banned' }, passwordChangedAt: null };
  await cls.run(async () => {
    await expect(guard.canActivate(context(openRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('rejects a token issued before the password change', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = {
    state: { status: 'open' },
    passwordChangedAt: new Date('2026-10-26T12:00:05Z'),
  };
  await cls.run(async () => {
    await expect(
      guard.canActivate(context(closedRoute, { nortly_access: token })),
    ).rejects.toMatchObject({ status: 401, code: 'unauthenticated' });
    expect(findPrincipal(cls)).toBeNull();
  });
});

it('accepts a token issued in the same second as the password change', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = {
    state: { status: 'open' },
    passwordChangedAt: new Date('2026-10-26T12:00:00.700Z'),
  };
  await cls.run(async () => {
    await expect(guard.canActivate(context(closedRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
  });
});

it('treats a token issued before the password change as anonymous on a public route', async () => {
  const { guard, cls, token, account } = await setup();
  account.snapshot = {
    state: { status: 'open' },
    passwordChangedAt: new Date('2026-10-26T12:00:05Z'),
  };
  await cls.run(async () => {
    await expect(guard.canActivate(context(openRoute, { nortly_access: token }))).resolves.toBe(
      true,
    );
    expect(findPrincipal(cls)).toBeNull();
  });
});
