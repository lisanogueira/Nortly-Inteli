import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import type { OAuthAuthorizationAttempt } from '../../auth';
import { Public } from '../../common/public.decorator';
import { Staff } from '../../common/staff.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { ENV, type Env } from '../../config/env';
import { oauthFailurePath } from '../admin-oauth-failure';
import {
  adminInviteCookieName,
  adminOAuthStateCookieName,
  adminSessionCookieName,
  clearAdminSessionCookie,
  setAdminSessionCookie,
} from '../cookies';
import type { AdminLogoutResponse, AdminSession } from '../dtos/admin-session.dto';
import {
  mfaCodeBodySchema,
  recoveryCodeBodySchema,
  type AdminSessionResponse,
  type MfaCodeBody,
  type MfaEnrollmentConfirmation,
  type MfaEnrollmentResponse,
  type RecoveryCodeBody,
  type RecoveryCodesResponse,
} from '../dtos/mfa.dto';
import { AdminLogoutUseCase } from '../use-cases/admin-logout.use-case';
import { AnswerMfaChallengeUseCase } from '../use-cases/answer-mfa-challenge.use-case';
import { CompleteAdminOAuthUseCase } from '../use-cases/complete-admin-oauth.use-case';
import { ConfirmMfaEnrollmentUseCase } from '../use-cases/confirm-mfa-enrollment.use-case';
import { GetAdminSessionUseCase } from '../use-cases/get-admin-session.use-case';
import { RecoverWithCodeUseCase } from '../use-cases/recover-with-code.use-case';
import { RegenerateRecoveryCodesUseCase } from '../use-cases/regenerate-recovery-codes.use-case';
import { StartAdminOAuthUseCase } from '../use-cases/start-admin-oauth.use-case';
import { StartMfaEnrollmentUseCase } from '../use-cases/start-mfa-enrollment.use-case';
import { StepUpUseCase } from '../use-cases/step-up.use-case';

const secondFactorPath = '/entrar/segundo-fator';

@Controller('admin/auth')
export class AdminAuthController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(StartAdminOAuthUseCase) private readonly startOAuth: StartAdminOAuthUseCase,
    @Inject(CompleteAdminOAuthUseCase) private readonly completeOAuth: CompleteAdminOAuthUseCase,
    @Inject(GetAdminSessionUseCase) private readonly getSession: GetAdminSessionUseCase,
    @Inject(AdminLogoutUseCase) private readonly logoutUseCase: AdminLogoutUseCase,
    @Inject(StartMfaEnrollmentUseCase) private readonly startEnrollment: StartMfaEnrollmentUseCase,
    @Inject(ConfirmMfaEnrollmentUseCase)
    private readonly confirmEnrollment: ConfirmMfaEnrollmentUseCase,
    @Inject(AnswerMfaChallengeUseCase) private readonly answerChallenge: AnswerMfaChallengeUseCase,
    @Inject(RecoverWithCodeUseCase) private readonly recoverWithCode: RecoverWithCodeUseCase,
    @Inject(RegenerateRecoveryCodesUseCase)
    private readonly regenerateCodes: RegenerateRecoveryCodesUseCase,
    @Inject(StepUpUseCase) private readonly stepUpUseCase: StepUpUseCase,
  ) {}

  @Public()
  @Get('google/start')
  async googleStart(
    @Query('invite') invite: string | undefined,
    @Res() reply: FastifyReply,
  ): Promise<FastifyReply> {
    try {
      const attempt = await this.beginOAuth(invite, reply);
      return await reply.redirect(attempt.authorizationUrl, HttpStatus.FOUND);
    } catch (error) {
      return reply.redirect(this.adminUrl(oauthFailurePath(error)), HttpStatus.FOUND);
    }
  }

  @Public()
  @Get('google/callback')
  async googleCallback(
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') providerError: string | undefined,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<FastifyReply> {
    let destination: string;
    try {
      const { token } = await this.completeOAuth.execute({
        code,
        state,
        cookieValue: request.cookies[adminOAuthStateCookieName],
        providerError: providerError ?? null,
        requestId: request.id,
        inviteToken: request.cookies[adminInviteCookieName],
      });
      setAdminSessionCookie(reply, this.env, token);
      destination = secondFactorPath;
    } catch (error) {
      destination = oauthFailurePath(error);
    } finally {
      reply.setCookie(adminOAuthStateCookieName, '', this.completeOAuth.stateCookieOptions());
      reply.setCookie(adminInviteCookieName, '', this.startOAuth.inviteCookieClearOptions());
    }
    return reply.redirect(this.adminUrl(destination), HttpStatus.FOUND);
  }

  @Get('session')
  @Staff(null, { stage: 'any' })
  session(@Req() request: FastifyRequest): Promise<AdminSession> {
    return this.getSession.execute(request.cookies[adminSessionCookieName]);
  }

  @Post('mfa/enrollment')
  @HttpCode(HttpStatus.OK)
  @Staff(null, { stage: 'mfa_pending' })
  mfaEnrollment(@Req() request: FastifyRequest): Promise<MfaEnrollmentResponse> {
    return this.startEnrollment.execute(request.cookies[adminSessionCookieName]);
  }

  @Post('mfa/enrollment/confirm')
  @HttpCode(HttpStatus.OK)
  @Staff(null, { stage: 'mfa_pending' })
  async confirmMfaEnrollment(
    @Body(new ZodValidationPipe(mfaCodeBodySchema)) body: MfaCodeBody,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<MfaEnrollmentConfirmation> {
    const { token, session, recoveryCodes } = await this.confirmEnrollment.execute({
      token: request.cookies[adminSessionCookieName],
      code: body.code,
      requestId: request.id,
    });
    setAdminSessionCookie(reply, this.env, token);
    return { session, recoveryCodes };
  }

  @Post('mfa/challenge')
  @HttpCode(HttpStatus.OK)
  @Staff(null, { stage: 'mfa_pending' })
  async mfaChallenge(
    @Body(new ZodValidationPipe(mfaCodeBodySchema)) body: MfaCodeBody,
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AdminSessionResponse> {
    const { token, session } = await this.answerChallenge.execute({
      token: request.cookies[adminSessionCookieName],
      code: body.code,
      requestId: request.id,
    });
    setAdminSessionCookie(reply, this.env, token);
    return { session };
  }

  @Post('mfa/recovery')
  @HttpCode(HttpStatus.OK)
  @Staff(null, { stage: 'mfa_pending' })
  mfaRecovery(
    @Body(new ZodValidationPipe(recoveryCodeBodySchema)) body: RecoveryCodeBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminSessionResponse> {
    return this.recoverWithCode.execute({
      token: request.cookies[adminSessionCookieName],
      recoveryCode: body.recoveryCode,
      requestId: request.id,
    });
  }

  @Post('step-up')
  @HttpCode(HttpStatus.OK)
  @Staff(null)
  stepUp(
    @Body(new ZodValidationPipe(mfaCodeBodySchema)) body: MfaCodeBody,
    @Req() request: FastifyRequest,
  ): Promise<AdminSessionResponse> {
    return this.stepUpUseCase.execute({
      token: request.cookies[adminSessionCookieName],
      code: body.code,
      requestId: request.id,
    });
  }

  @Post('recovery-codes')
  @HttpCode(HttpStatus.OK)
  @Staff(null, { recentMfa: true })
  recoveryCodes(@Req() request: FastifyRequest): Promise<RecoveryCodesResponse> {
    return this.regenerateCodes.execute({
      token: request.cookies[adminSessionCookieName],
      requestId: request.id,
    });
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<AdminLogoutResponse> {
    await this.logoutUseCase.execute({
      token: request.cookies[adminSessionCookieName],
      origin: request.headers.origin,
    });
    clearAdminSessionCookie(reply, this.env);
    return { ok: true };
  }

  private async beginOAuth(
    invite: string | undefined,
    reply: FastifyReply,
  ): Promise<OAuthAuthorizationAttempt> {
    if (invite === undefined || invite === '') {
      const attempt = this.startOAuth.execute();
      reply.setCookie(attempt.cookie.name, attempt.cookie.value, attempt.cookie.options);
      return attempt;
    }
    const { attempt, inviteCookie } = await this.startOAuth.executeWithInvite(invite);
    reply.setCookie(attempt.cookie.name, attempt.cookie.value, attempt.cookie.options);
    reply.setCookie(inviteCookie.name, inviteCookie.value, inviteCookie.options);
    return attempt;
  }

  private adminUrl(path: string): string {
    return new URL(path, this.env.ADMIN_URL).toString();
  }
}
