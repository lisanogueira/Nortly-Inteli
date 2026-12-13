import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Query,
  Req,
  Res,
} from '@nestjs/common';
import type { FastifyReply, FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { AppError, UnauthorizedError } from '../../common/app-error';
import { getPrincipal } from '../../common/principal-context';
import { Public } from '../../common/public.decorator';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { ENV, type Env } from '../../config/env';
import { rateLimits } from '../../config/rate-limits';
import { clearSessionCookies, refreshCookieName, setSessionCookies } from '../cookies';
import {
  forgotPasswordBodySchema,
  loginBodySchema,
  oauthProviderSchema,
  resetPasswordBodySchema,
  type ForgotPasswordBody,
  type LoginBody,
  type OAuthProviderParam,
  type ResetPasswordBody,
  type UserResponse,
} from '../dtos/auth.dto';
import { GetCurrentUserUseCase } from '../use-cases/get-current-user.use-case';
import { LoginUseCase } from '../use-cases/login.use-case';
import { LogoutUseCase } from '../use-cases/logout.use-case';
import {
  OAuthAuthorizationUseCase,
  studentStateCookieName,
} from '../use-cases/oauth-authorization.use-case';
import { OAuthLoginUseCase } from '../use-cases/oauth-login.use-case';
import { RefreshSessionUseCase } from '../use-cases/refresh-session.use-case';
import { RequestPasswordResetUseCase } from '../use-cases/request-password-reset.use-case';
import { ResetPasswordUseCase } from '../use-cases/reset-password.use-case';

function oauthFailure(error: unknown): string {
  if (!(error instanceof AppError)) return 'error';
  if (error.code === 'account_suspended') return 'suspended';
  return error.code === 'account_banned' ? 'banned' : 'error';
}

interface OkResponse {
  ok: true;
}

@Controller('auth')
export class AuthController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(LoginUseCase) private readonly loginUseCase: LoginUseCase,
    @Inject(GetCurrentUserUseCase) private readonly getCurrentUser: GetCurrentUserUseCase,
    @Inject(LogoutUseCase) private readonly logoutUseCase: LogoutUseCase,
    @Inject(RefreshSessionUseCase) private readonly refreshSession: RefreshSessionUseCase,
    @Inject(OAuthLoginUseCase) private readonly oauthLogin: OAuthLoginUseCase,
    @Inject(OAuthAuthorizationUseCase)
    private readonly oauthAuthorization: OAuthAuthorizationUseCase,
    @Inject(RequestPasswordResetUseCase)
    private readonly requestPasswordReset: RequestPasswordResetUseCase,
    @Inject(ResetPasswordUseCase) private readonly resetPasswordUseCase: ResetPasswordUseCase,
  ) {}

  @Public()
  @RateLimit(rateLimits.login)
  @Post('login')
  @HttpCode(HttpStatus.OK)
  async login(
    @Body(new ZodValidationPipe(loginBodySchema)) body: LoginBody,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<UserResponse> {
    const { user, access, refresh } = await this.loginUseCase.execute(body);
    setSessionCookies(reply, this.env, { access, refresh });
    return { user };
  }

  @Public()
  @Get('oauth/:provider/start')
  async oauthStart(
    @Param('provider', new ZodValidationPipe(oauthProviderSchema)) provider: OAuthProviderParam,
    @Res() reply: FastifyReply,
  ): Promise<FastifyReply> {
    try {
      const attempt = this.oauthAuthorization.begin(provider);
      reply.setCookie(attempt.cookie.name, attempt.cookie.value, attempt.cookie.options);
      return await reply.redirect(attempt.authorizationUrl, HttpStatus.FOUND);
    } catch {
      const destination = new URL('/entrar?oauth=error', this.env.APP_URL);
      return reply.redirect(destination.toString(), HttpStatus.FOUND);
    }
  }

  @Public()
  @RateLimit(rateLimits.oauthCallback)
  @Get('oauth/:provider/callback')
  async oauthCallback(
    @Param('provider', new ZodValidationPipe(oauthProviderSchema)) provider: OAuthProviderParam,
    @Query('code') code: string | undefined,
    @Query('state') state: string | undefined,
    @Query('error') providerError: string | undefined,
    @Req() request: FastifyRequest,
    @Res() reply: FastifyReply,
  ): Promise<FastifyReply> {
    try {
      if (providerError) throw new UnauthorizedError('oauth_failed', 'Social sign in failed');
      const profile = await this.oauthAuthorization.complete(
        provider,
        code,
        state,
        request.cookies[studentStateCookieName],
      );
      const { user, access, refresh } = await this.oauthLogin.executeProfile(provider, profile);
      setSessionCookies(reply, this.env, { access, refresh });
      const destination = new URL(user.onboardingCompleted ? '/' : '/onboarding', this.env.APP_URL);
      return await reply.redirect(destination.toString(), HttpStatus.FOUND);
    } catch (error) {
      const destination = new URL(`/entrar?oauth=${oauthFailure(error)}`, this.env.APP_URL);
      return await reply.redirect(destination.toString(), HttpStatus.FOUND);
    } finally {
      reply.setCookie(
        studentStateCookieName,
        '',
        this.oauthAuthorization.stateCookieOptions(provider),
      );
    }
  }

  @Get('me')
  async me(): Promise<UserResponse> {
    return { user: await this.getCurrentUser.execute(getPrincipal(this.cls)) };
  }

  @Public()
  @RateLimit(rateLimits.refresh)
  @Post('refresh')
  @HttpCode(HttpStatus.NO_CONTENT)
  async refresh(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<void> {
    try {
      const { access, refresh } = await this.refreshSession.execute(
        request.cookies[refreshCookieName],
      );
      setSessionCookies(reply, this.env, { access, refresh });
    } catch (error) {
      if (error instanceof AppError && (error.status === 401 || error.status === 403)) {
        clearSessionCookies(reply, this.env);
      }
      throw error;
    }
  }

  @Public()
  @Post('logout')
  @HttpCode(HttpStatus.OK)
  async logout(
    @Req() request: FastifyRequest,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<OkResponse> {
    try {
      await this.logoutUseCase.execute(request.cookies[refreshCookieName]);
    } finally {
      clearSessionCookies(reply, this.env);
    }
    return { ok: true };
  }

  @Public()
  @RateLimit(rateLimits.passwordForgot)
  @Post('password/forgot')
  @HttpCode(HttpStatus.OK)
  async forgotPassword(
    @Body(new ZodValidationPipe(forgotPasswordBodySchema)) body: ForgotPasswordBody,
  ): Promise<OkResponse> {
    await this.requestPasswordReset.execute(body);
    return { ok: true };
  }

  @Public()
  @RateLimit(rateLimits.passwordReset)
  @Post('password/reset')
  @HttpCode(HttpStatus.NO_CONTENT)
  async resetPassword(
    @Body(new ZodValidationPipe(resetPasswordBodySchema)) body: ResetPasswordBody,
  ): Promise<void> {
    await this.resetPasswordUseCase.execute(body);
  }
}
