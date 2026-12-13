import { Body, Controller, Get, HttpCode, HttpStatus, Inject, Param, Post } from '@nestjs/common';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { ZodValidationPipe } from '../../common/zod-validation.pipe';
import { rateLimits } from '../../config/rate-limits';
import {
  createEssaySchema,
  saveVersionSchema,
  versionNumberSchema,
  type CreateEssayBody,
  type SaveVersionBody,
} from '../dtos/writing-lab.dto';
import {
  EssaysUseCase,
  type EssayListResponse,
  type PromptsResponse,
} from '../use-cases/essays.use-case';
import { GeneratePromptUseCase } from '../use-cases/generate-prompt.use-case';
import { ReviewVersionUseCase } from '../use-cases/review-version.use-case';

type EssayView = Awaited<ReturnType<EssaysUseCase['get']>>;
type GeneratedPromptView = Awaited<ReturnType<GeneratePromptUseCase['execute']>>;

@Controller('writing-lab')
export class WritingLabController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(EssaysUseCase) private readonly essays: EssaysUseCase,
    @Inject(ReviewVersionUseCase) private readonly reviewVersion: ReviewVersionUseCase,
    @Inject(GeneratePromptUseCase) private readonly generatePrompt: GeneratePromptUseCase,
  ) {}

  @Get('prompts')
  prompts(): Promise<PromptsResponse> {
    return this.essays.prompts(getPrincipal(this.cls).userId);
  }

  @RateLimit(rateLimits.analyzeResume)
  @Post('prompts/generate')
  @HttpCode(HttpStatus.CREATED)
  generate(): Promise<GeneratedPromptView> {
    return this.generatePrompt.execute(getPrincipal(this.cls).userId);
  }

  @Get('essays')
  list(): Promise<EssayListResponse> {
    return this.essays.list(getPrincipal(this.cls).userId);
  }

  @Post('essays')
  @HttpCode(HttpStatus.CREATED)
  create(
    @Body(new ZodValidationPipe(createEssaySchema)) body: CreateEssayBody,
  ): Promise<EssayView> {
    return this.essays.create(getPrincipal(this.cls).userId, body);
  }

  @Get('essays/:essayId')
  get(@Param('essayId') essayId: string): Promise<EssayView> {
    return this.essays.get(getPrincipal(this.cls).userId, essayId);
  }

  @Post('essays/:essayId/versions')
  @HttpCode(HttpStatus.CREATED)
  saveVersion(
    @Param('essayId') essayId: string,
    @Body(new ZodValidationPipe(saveVersionSchema)) body: SaveVersionBody,
  ): Promise<EssayView> {
    return this.essays.saveVersion(getPrincipal(this.cls).userId, essayId, body.text);
  }

  @RateLimit(rateLimits.analyzeResume)
  @Post('essays/:essayId/versions/:number/review')
  review(
    @Param('essayId') essayId: string,
    @Param('number', new ZodValidationPipe(versionNumberSchema)) number: number,
  ): Promise<EssayView> {
    return this.reviewVersion.execute(getPrincipal(this.cls).userId, essayId, number);
  }
}
