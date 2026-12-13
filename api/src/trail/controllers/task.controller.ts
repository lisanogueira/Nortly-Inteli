import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import {
  completeBodySchema,
  quizAnswerSchema,
  type AnswerCheck,
  type CompleteBody,
  type QuizAnswer,
  type QuizResult,
  type TaskDetail,
} from '../dtos/task.dto';
import { CheckAnswerUseCase } from '../use-cases/check-answer.use-case';
import { CompleteTaskUseCase } from '../use-cases/complete-task.use-case';
import { GetTaskUseCase } from '../use-cases/get-task.use-case';

@Controller('tasks')
export class TaskController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetTaskUseCase) private readonly getTask: GetTaskUseCase,
    @Inject(CheckAnswerUseCase) private readonly checkAnswer: CheckAnswerUseCase,
    @Inject(CompleteTaskUseCase) private readonly completeTask: CompleteTaskUseCase,
  ) {}

  @Get(':taskId')
  task(@Param('taskId') taskId: string): Promise<TaskDetail> {
    return this.getTask.execute(getPrincipal(this.cls).userId, taskId);
  }

  @Post(':taskId/answers')
  @HttpCode(HttpStatus.OK)
  check(
    @Param('taskId') taskId: string,
    @Body(new ZodValidationPipe(quizAnswerSchema)) body: QuizAnswer,
  ): Promise<AnswerCheck> {
    return this.checkAnswer.execute(getPrincipal(this.cls).userId, taskId, body);
  }

  @Post(':taskId/complete')
  @HttpCode(HttpStatus.OK)
  complete(
    @Param('taskId') taskId: string,
    @Body(new ZodValidationPipe(completeBodySchema)) body: CompleteBody,
  ): Promise<QuizResult> {
    return this.completeTask.execute(getPrincipal(this.cls).userId, taskId, body.answers);
  }
}
