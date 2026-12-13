import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { Module } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { BillingModule } from '../billing';
import { CLOCK, systemClock } from '../common/clock';
import { ENV, type Env } from '../config/env';
import { SettingsModule } from '../settings';
import { TrailModule } from '../trail';
import { AiToolsController } from './controllers/ai-tools.controller';
import { InterviewController } from './controllers/interview.controller';
import { InFlightAnalyses } from './in-flight-analyses';
import { BEDROCK_RUNTIME, type BedrockRuntime } from './interfaces/bedrock-runtime';
import { INTERVIEW_EVALUATOR } from './interfaces/interview-evaluator';
import { INTERVIEW_REPOSITORY } from './interfaces/interview.repository';
import { PDF_TEXT_EXTRACTOR } from './interfaces/pdf-text-extractor';
import { RESUME_ANALYSIS_REPOSITORY } from './interfaces/resume-analysis.repository';
import { RESUME_ANALYZER, type ResumeAnalyzer } from './interfaces/resume-analyzer';
import { PrismaInterviewRepository } from './repositories/prisma-interview.repository';
import { PrismaResumeAnalysisRepository } from './repositories/prisma-resume-analysis.repository';
import { SavedAiResults } from './saved-ai-results';
import { BedrockResumeAnalyzer } from './services/bedrock-resume-analyzer';
import { DurationInterviewEvaluator } from './services/duration-interview-evaluator';
import { HeuristicResumeAnalyzer } from './services/heuristic-resume-analyzer';
import { UnpdfTextExtractor } from './services/unpdf-text-extractor';
import { AnalyzeResumeUseCase } from './use-cases/analyze-resume.use-case';
import { CompleteInterviewUseCase } from './use-cases/complete-interview.use-case';
import { DiscardInterviewUseCase } from './use-cases/discard-interview.use-case';
import { GetAiUsageUseCase } from './use-cases/get-ai-usage.use-case';
import { GetLatestResumeAnalysisUseCase } from './use-cases/get-latest-resume-analysis.use-case';
import { StartInterviewUseCase } from './use-cases/start-interview.use-case';

@Module({
  imports: [BillingModule, SettingsModule, TrailModule],
  controllers: [AiToolsController, InterviewController],
  providers: [
    { provide: PDF_TEXT_EXTRACTOR, useClass: UnpdfTextExtractor },
    {
      provide: BEDROCK_RUNTIME,
      inject: [ENV],
      useFactory: (env: Env): BedrockRuntime =>
        new BedrockRuntimeClient({ region: env.BEDROCK_REGION }),
    },
    {
      provide: RESUME_ANALYZER,
      inject: [ENV, BEDROCK_RUNTIME, PinoLogger],
      useFactory: (env: Env, runtime: BedrockRuntime, logger: PinoLogger): ResumeAnalyzer =>
        env.RESUME_ANALYZER === 'bedrock' && env.RESUME_MODEL_ID !== undefined
          ? new BedrockResumeAnalyzer(
              runtime,
              { modelId: env.RESUME_MODEL_ID, timeoutMs: env.RESUME_AI_TIMEOUT_MS },
              logger,
            )
          : new HeuristicResumeAnalyzer(),
    },
    { provide: RESUME_ANALYSIS_REPOSITORY, useClass: PrismaResumeAnalysisRepository },
    { provide: INTERVIEW_EVALUATOR, useClass: DurationInterviewEvaluator },
    { provide: INTERVIEW_REPOSITORY, useClass: PrismaInterviewRepository },
    { provide: CLOCK, useValue: systemClock },
    SavedAiResults,
    InFlightAnalyses,
    GetAiUsageUseCase,
    AnalyzeResumeUseCase,
    GetLatestResumeAnalysisUseCase,
    StartInterviewUseCase,
    CompleteInterviewUseCase,
    DiscardInterviewUseCase,
  ],
  exports: [RESUME_ANALYSIS_REPOSITORY, INTERVIEW_REPOSITORY, SavedAiResults],
})
export class AiToolsModule {}
