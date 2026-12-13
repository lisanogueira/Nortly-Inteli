import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { setStaffPrincipal } from '../../common/staff-principal';
import { STAFF_KEY, type StaffRequirement } from '../../common/staff.decorator';
import { adminSessionCookieName } from '../cookies';
import { StaffAccess } from '../staff-access';

export const adminActivityHeader = 'x-admin-activity';
export const adminCsrfHeader = 'x-admin-csrf';

function single(value: string | string[] | undefined): string | undefined {
  return Array.isArray(value) ? value[0] : value;
}

@Injectable()
export class StaffGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(StaffAccess) private readonly access: Pick<StaffAccess, 'authorize'>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const requirement = this.reflector.getAllAndOverride<StaffRequirement | undefined>(STAFF_KEY, [
      context.getHandler(),
      context.getClass(),
    ]);
    if (!requirement) return true;
    const request = context
      .switchToHttp()
      .getRequest<Pick<FastifyRequest, 'cookies' | 'headers' | 'method'>>();
    const principal = await this.access.authorize({
      token: request.cookies[adminSessionCookieName],
      method: request.method,
      origin: single(request.headers.origin),
      csrfToken: single(request.headers[adminCsrfHeader]),
      humanActivity: single(request.headers[adminActivityHeader]) === '1',
      requirement,
    });
    setStaffPrincipal(this.cls, principal);
    return true;
  }
}
