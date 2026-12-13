import {
  Body,
  Controller,
  Delete,
  HttpCode,
  HttpStatus,
  Inject,
  Param,
  Post,
} from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  interviewAnswersBodySchema,
  type InterviewAnswersBody,
  type InterviewResultView,
  type InterviewSessionView,
} from '../dtos/ai-tools.dto';
import { CompleteInterviewUseCase } from '../use-cases/complete-interview.use-case';
import { DiscardInterviewUseCase } from '../use-cases/discard-interview.use-case';
import { StartInterviewUseCase } from '../use-cases/start-interview.use-case';

@Controller('ai/interviews')
export class InterviewController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(StartInterviewUseCase) private readonly startInterview: StartInterviewUseCase,
    @Inject(CompleteInterviewUseCase) private readonly completeInterview: CompleteInterviewUseCase,
    @Inject(DiscardInterviewUseCase) private readonly discardInterview: DiscardInterviewUseCase,
  ) {}

  @Post()
  @HttpCode(HttpStatus.CREATED)
  start(): Promise<InterviewSessionView> {
    return this.startInterview.execute(getPrincipal(this.cls).userId);
  }

  @Post(':id/complete')
  @HttpCode(HttpStatus.OK)
  complete(
    @Param('id') id: string,
    @Body(new ZodValidationPipe(interviewAnswersBodySchema)) body: InterviewAnswersBody,
  ): Promise<InterviewResultView> {
    return this.completeInterview.execute(getPrincipal(this.cls).userId, id, body.answers);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  discard(@Param('id') id: string): Promise<void> {
    return this.discardInterview.execute(getPrincipal(this.cls).userId, id);
  }
}
