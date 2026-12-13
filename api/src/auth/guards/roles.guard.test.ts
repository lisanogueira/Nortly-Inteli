import { AsyncLocalStorage } from 'node:async_hooks';
import { Reflector } from '@nestjs/core';
import { ExecutionContextHost } from '@nestjs/core/helpers/execution-context-host';
import { ClsService } from 'nestjs-cls';
import { setPrincipal } from '../../common/principal-context';
import { Roles } from '../../common/roles.decorator';
import { RolesGuard } from './roles.guard';

class Routes {
  readonly label = 'routes';
}

const adminRoute = (): void => undefined;
const anyoneRoute = (): void => undefined;
Roles('admin')(adminRoute);

function context(handler: () => void) {
  return new ExecutionContextHost([{}, {}], Routes, handler);
}

function setup() {
  const cls = new ClsService(new AsyncLocalStorage());
  return { cls, guard: new RolesGuard(new Reflector(), cls) };
}

it('lets routes without @Roles through', () => {
  const { guard, cls } = setup();
  cls.run(() => {
    expect(guard.canActivate(context(anyoneRoute))).toBe(true);
  });
});

it('accepts a principal holding the admin role', () => {
  const { guard, cls } = setup();
  cls.run(() => {
    setPrincipal(cls, { userId: 'u', role: 'admin' });
    expect(guard.canActivate(context(adminRoute))).toBe(true);
  });
});

it('refuses a user on an admin route with forbidden', () => {
  const { guard, cls } = setup();
  cls.run(() => {
    setPrincipal(cls, { userId: 'u', role: 'user' });
    expect(() => guard.canActivate(context(adminRoute))).toThrow(
      expect.objectContaining({ status: 403, code: 'forbidden' }),
    );
  });
});

it('refuses a request without a principal', () => {
  const { guard, cls } = setup();
  cls.run(() => {
    expect(() => guard.canActivate(context(adminRoute))).toThrow(
      expect.objectContaining({ code: 'forbidden' }),
    );
  });
});
