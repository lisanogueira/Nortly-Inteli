import type { ClsService } from 'nestjs-cls';
import { z } from 'zod';
import { UnauthorizedError } from './app-error';
import type { Principal } from './principal';

const principalKey = 'principal';

const principalSchema = z.object({
  userId: z.string(),
  role: z.enum(['user', 'admin']),
});

export type PrincipalContext = Pick<ClsService, 'get' | 'set' | 'isActive'>;

export function setPrincipal(cls: PrincipalContext, principal: Principal): void {
  cls.set(principalKey, principal);
}

export function findPrincipal(cls: PrincipalContext): Principal | null {
  if (!cls.isActive()) return null;
  const value: unknown = cls.get(principalKey);
  const parsed = principalSchema.safeParse(value);
  return parsed.success ? parsed.data : null;
}

export function getPrincipal(cls: PrincipalContext): Principal {
  const principal = findPrincipal(cls);
  if (!principal) throw new UnauthorizedError('unauthenticated', 'Authentication required');
  return principal;
}
