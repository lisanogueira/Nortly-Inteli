import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { ClsService } from 'nestjs-cls';
import { ForbiddenError } from '../../common/app-error';
import type { Role } from '../../common/principal';
import { findPrincipal } from '../../common/principal-context';
import { ROLES_KEY } from '../../common/roles.decorator';

@Injectable()
export class RolesGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ClsService) private readonly cls: ClsService,
  ) {}

  canActivate(context: ExecutionContext): boolean {
    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!roles || roles.length === 0) return true;
    const role = findPrincipal(this.cls)?.role;
    if (role && roles.includes(role)) return true;
    throw new ForbiddenError('forbidden', 'Insufficient role');
  }
}
