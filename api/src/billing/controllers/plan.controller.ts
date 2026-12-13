import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Inject,
  Patch,
  Post,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  resumeSchema,
  subscribeSchema,
  type PlanOverviewView,
  type ResumeBody,
  type SubscribeBody,
} from '../dtos/plan.dto';
import { CancelSubscriptionUseCase } from '../use-cases/cancel-subscription.use-case';
import { GetPlanUseCase } from '../use-cases/get-plan.use-case';
import { ResumeSubscriptionUseCase } from '../use-cases/resume-subscription.use-case';
import { SubscribeUseCase } from '../use-cases/subscribe.use-case';

const invalidPayment = { code: 'invalid_payment', message: 'Invalid payment data' };

@Controller()
export class PlanController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetPlanUseCase) private readonly getPlan: GetPlanUseCase,
    @Inject(SubscribeUseCase) private readonly subscribeUseCase: SubscribeUseCase,
    @Inject(CancelSubscriptionUseCase) private readonly cancelUseCase: CancelSubscriptionUseCase,
    @Inject(ResumeSubscriptionUseCase) private readonly resumeUseCase: ResumeSubscriptionUseCase,
  ) {}

  @Get('plans')
  plan(): Promise<PlanOverviewView> {
    return this.getPlan.execute(getPrincipal(this.cls).userId);
  }

  @Post('subscription')
  subscribe(
    @Body(new ZodValidationPipe(subscribeSchema, invalidPayment)) body: SubscribeBody,
  ): Promise<PlanOverviewView> {
    return this.subscribeUseCase.execute(getPrincipal(this.cls).userId, body);
  }

  @Delete('subscription')
  @HttpCode(HttpStatus.OK)
  cancel(): Promise<PlanOverviewView> {
    return this.cancelUseCase.execute(getPrincipal(this.cls).userId);
  }

  @Patch('subscription')
  resume(@Body(new ZodValidationPipe(resumeSchema)) body: ResumeBody): Promise<PlanOverviewView> {
    return this.resumeUseCase.execute(getPrincipal(this.cls).userId, body);
  }
}
