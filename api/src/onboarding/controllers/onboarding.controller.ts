import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
  Res,
} from '@nestjs/common';
import type { FastifyReply } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { setSessionCookies } from '../../auth';
import { findPrincipal, getPrincipal } from '../../common/principal-context';
import { Public } from '../../common/public.decorator';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { ENV, type Env } from '../../config/env';
import { rateLimits } from '../../config/rate-limits';
import {
  completeOnboardingBodySchema,
  discoveryRequestSchema,
  registerBodySchema,
  type CareersResponse,
  type CompleteOnboardingBody,
  type CompleteOnboardingResult,
  type DiscoveryQuestionsResponse,
  type DiscoveryRequest,
  type DiscoveryResponse,
  type Ok,
  type RegisterBody,
  type RegisterResult,
} from '../dtos/onboarding.dto';
import { CompleteOnboardingUseCase } from '../use-cases/complete-onboarding.use-case';
import { GetDiscoveryQuestionsUseCase } from '../use-cases/get-discovery-questions.use-case';
import { JoinWaitlistUseCase } from '../use-cases/join-waitlist.use-case';
import { ListOnboardingCareersUseCase } from '../use-cases/list-onboarding-careers.use-case';
import { RegisterUseCase } from '../use-cases/register.use-case';
import { SuggestCareersUseCase } from '../use-cases/suggest-careers.use-case';

const invalidAnswers = { code: 'invalid_answers', message: 'Invalid discovery answers' };
const invalidOnboarding = { code: 'invalid_onboarding', message: 'Invalid onboarding data' };

@Controller('onboarding')
export class OnboardingController {
  constructor(
    @Inject(ENV) private readonly env: Env,
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(ListOnboardingCareersUseCase)
    private readonly listCareers: ListOnboardingCareersUseCase,
    @Inject(GetDiscoveryQuestionsUseCase)
    private readonly getQuestions: GetDiscoveryQuestionsUseCase,
    @Inject(SuggestCareersUseCase) private readonly suggest: SuggestCareersUseCase,
    @Inject(JoinWaitlistUseCase) private readonly joinWaitlist: JoinWaitlistUseCase,
    @Inject(CompleteOnboardingUseCase) private readonly complete: CompleteOnboardingUseCase,
    @Inject(RegisterUseCase) private readonly registerUseCase: RegisterUseCase,
  ) {}

  @Public()
  @Get('careers')
  careers(): Promise<CareersResponse> {
    return this.listCareers.execute();
  }

  @Public()
  @RateLimit(rateLimits.discovery)
  @Get('discovery')
  discovery(): Promise<DiscoveryQuestionsResponse> {
    return this.getQuestions.execute();
  }

  @Public()
  @RateLimit(rateLimits.discovery)
  @Post('discovery')
  @HttpCode(HttpStatus.OK)
  suggestions(
    @Body(new ZodValidationPipe(discoveryRequestSchema, invalidAnswers)) body: DiscoveryRequest,
  ): Promise<DiscoveryResponse> {
    return this.suggest.execute(body.answers);
  }

  @Public()
  @Post('careers/:careerId/waitlist')
  @HttpCode(HttpStatus.OK)
  async waitlist(@Param('careerId') careerId: string): Promise<Ok> {
    await this.joinWaitlist.execute(careerId, findPrincipal(this.cls)?.userId ?? null);
    return { ok: true };
  }

  @Post('complete')
  @HttpCode(HttpStatus.OK)
  completeOnboarding(
    @Body(new ZodValidationPipe(completeOnboardingBodySchema, invalidOnboarding))
    body: CompleteOnboardingBody,
  ): Promise<CompleteOnboardingResult> {
    return this.complete.execute(getPrincipal(this.cls).userId, body);
  }

  @Public()
  @RateLimit(rateLimits.register)
  @Post('register')
  @HttpCode(HttpStatus.OK)
  async register(
    @Body(new ZodValidationPipe(registerBodySchema, invalidOnboarding)) body: RegisterBody,
    @Res({ passthrough: true }) reply: FastifyReply,
  ): Promise<RegisterResult> {
    const { access, refresh, careerId, firstTaskId, user } =
      await this.registerUseCase.execute(body);
    setSessionCookies(reply, this.env, { access, refresh });
    return { careerId, firstTaskId, user };
  }
}
