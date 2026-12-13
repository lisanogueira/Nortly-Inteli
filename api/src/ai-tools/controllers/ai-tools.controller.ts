import { Controller, Get, HttpCode, HttpStatus, Inject, Post, Req } from '@nestjs/common';
import type { FastifyRequest } from 'fastify';
import { ClsService } from 'nestjs-cls';
import { getPrincipal } from '../../common/principal-context';
import { RateLimit } from '../../common/rate-limit.decorator';
import { rateLimits } from '../../config/rate-limits';
import type {
  AiUsageResponse,
  LatestResumeAnalysisView,
  ResumeAnalysisView,
} from '../dtos/ai-tools.dto';
import { readResumeUpload } from '../resume-upload';
import { AnalyzeResumeUseCase } from '../use-cases/analyze-resume.use-case';
import { GetAiUsageUseCase } from '../use-cases/get-ai-usage.use-case';
import { GetLatestResumeAnalysisUseCase } from '../use-cases/get-latest-resume-analysis.use-case';

@Controller('ai')
export class AiToolsController {
  constructor(
    @Inject(ClsService) private readonly cls: ClsService,
    @Inject(GetAiUsageUseCase) private readonly getUsage: GetAiUsageUseCase,
    @Inject(AnalyzeResumeUseCase) private readonly analyzeResume: AnalyzeResumeUseCase,
    @Inject(GetLatestResumeAnalysisUseCase)
    private readonly latestResume: GetLatestResumeAnalysisUseCase,
  ) {}

  @Get('usage')
  usage(): Promise<AiUsageResponse> {
    return this.getUsage.execute(getPrincipal(this.cls).userId);
  }

  @RateLimit(rateLimits.analyzeResume)
  @Post('resume/analyses')
  @HttpCode(HttpStatus.CREATED)
  async analyze(@Req() request: FastifyRequest): Promise<ResumeAnalysisView> {
    const userId = getPrincipal(this.cls).userId;
    return this.analyzeResume.execute(userId, await readResumeUpload(request));
  }

  @Get('resume/analyses/latest')
  latest(): Promise<LatestResumeAnalysisView> {
    return this.latestResume.execute(getPrincipal(this.cls).userId);
  }
}
