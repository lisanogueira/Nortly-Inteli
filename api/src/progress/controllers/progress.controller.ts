import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  timerBodySchema,
  type ProgressOverview,
  type TimerBody,
  type TimerCompletion,
} from '../dtos/progress.dto';
import { CompleteTimerUseCase } from '../use-cases/complete-timer.use-case';
import { GetProgressUseCase } from '../use-cases/get-progress.use-case';

@Controller()
export class ProgressController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetProgressUseCase) private readonly getProgress: GetProgressUseCase,
    @Inject(CompleteTimerUseCase) private readonly completeTimer: CompleteTimerUseCase,
  ) {}

  @Get('progress')
  overview(): Promise<ProgressOverview> {
    return this.getProgress.execute(getPrincipal(this.cls).userId);
  }

  @Post('timer/complete')
  @HttpCode(HttpStatus.OK)
  complete(
    @Body(new ZodValidationPipe(timerBodySchema)) body: TimerBody,
  ): Promise<TimerCompletion> {
    return this.completeTimer.execute(getPrincipal(this.cls).userId, body.activeSeconds);
  }
}
