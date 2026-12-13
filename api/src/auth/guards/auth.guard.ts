import { Inject, Injectable, type CanActivate, type ExecutionContext } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { UnauthorizedError } from '../../common/app-error';
import { setPrincipal } from '../../common/principal-context';
import { IS_PUBLIC_KEY } from '../../common/public.decorator';
import { STAFF_KEY } from '../../common/staff.decorator';
import { AccessCache } from '../access-cache';
import { accessDenial, issuedBeforePasswordChange } from '../access-denial';
import { accessCookieName } from '../cookies';
import { TOKEN_SIGNER, type TokenSigner } from '../interfaces/token-signer';

@Injectable()
export class AuthGuard implements CanActivate {
  constructor(
    @Inject(Reflector) private readonly reflector: Reflector,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(TOKEN_SIGNER) private readonly signer: TokenSigner,
    @Inject(AccessCache) private readonly status: Pick<AccessCache, 'accessOf'>,
  ) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const targets = [context.getHandler(), context.getClass()];
    if (this.reflector.getAllAndOverride<unknown>(STAFF_KEY, targets) !== undefined) return true;
    const isPublic =
      this.reflector.getAllAndOverride<boolean | undefined>(IS_PUBLIC_KEY, targets) === true;
    const request = context.switchToHttp().getRequest<Pick<FastifyRequest, 'cookies'>>();
    const token = request.cookies[accessCookieName];
    const claims = token ? await this.signer.verify(token) : null;
    const snapshot = claims ? await this.status.accessOf(claims.sub) : null;
    const state = snapshot?.state ?? null;
    const stale =
      claims && snapshot && issuedBeforePasswordChange(claims.issuedAt, snapshot.passwordChangedAt);
    if (claims && state?.status === 'open' && !stale) {
      setPrincipal(this.cls, { userId: claims.sub, role: claims.role });
      return true;
    }
    if (isPublic) return true;
    const denial = state ? accessDenial(state) : null;
    if (denial) throw denial;
    throw new UnauthorizedError('unauthenticated', 'Authentication required');
  }
}
