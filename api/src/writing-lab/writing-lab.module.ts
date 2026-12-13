import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { Module } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { CLOCK, systemClock } from '../common/clock';
import { ENV, type Env } from '../config/env';
import { WritingLabController } from './controllers/writing-lab.controller';
import { BEDROCK_CLIENT, type BedrockClient } from './interfaces/bedrock-client';
import { ESSAY_REVIEWER, type EssayReviewer } from './interfaces/essay-reviewer';
import { ESSAY_REPOSITORY } from './interfaces/essay.repository';
import { GENERATED_PROMPT_REPOSITORY } from './interfaces/generated-prompt.repository';
import {
  FALLBACK_PROMPT_GENERATOR,
  PROMPT_GENERATOR,
  type PromptGenerator,
} from './interfaces/prompt-generator';
import { PrismaEssayRepository } from './repositories/prisma-essay.repository';
import { PrismaGeneratedPromptRepository } from './repositories/prisma-generated-prompt.repository';
import { BedrockEssayReviewer } from './services/bedrock-essay-reviewer';
import { BedrockPromptGenerator } from './services/bedrock-prompt-generator';
import { HeuristicEssayReviewer } from './services/heuristic-essay-reviewer';
import { TemplatePromptGenerator } from './services/template-prompt-generator';
import { EssaysUseCase } from './use-cases/essays.use-case';
import { GeneratePromptUseCase } from './use-cases/generate-prompt.use-case';
import { ReviewVersionUseCase } from './use-cases/review-version.use-case';

@Module({
  controllers: [WritingLabController],
  providers: [
    {
      provide: BEDROCK_CLIENT,
      inject: [ENV],
      useFactory: (env: Env): BedrockClient =>
        new BedrockRuntimeClient({ region: env.BEDROCK_REGION }),
    },
    {
      provide: ESSAY_REVIEWER,
      inject: [ENV, BEDROCK_CLIENT, PinoLogger],
      useFactory: (env: Env, client: BedrockClient, logger: PinoLogger): EssayReviewer =>
        env.RESUME_ANALYZER === 'bedrock' && env.RESUME_MODEL_ID !== undefined
          ? new BedrockEssayReviewer(
              client,
              { modelId: env.RESUME_MODEL_ID, timeoutMs: env.RESUME_AI_TIMEOUT_MS },
              logger,
            )
          : new HeuristicEssayReviewer(),
    },
    {
      provide: PROMPT_GENERATOR,
      inject: [ENV, BEDROCK_CLIENT, PinoLogger],
      useFactory: (env: Env, client: BedrockClient, logger: PinoLogger): PromptGenerator =>
        env.RESUME_ANALYZER === 'bedrock' && env.RESUME_MODEL_ID !== undefined
          ? new BedrockPromptGenerator(
              client,
              { modelId: env.RESUME_MODEL_ID, timeoutMs: env.RESUME_AI_TIMEOUT_MS },
              logger,
            )
          : new TemplatePromptGenerator(),
    },
    { provide: FALLBACK_PROMPT_GENERATOR, useClass: TemplatePromptGenerator },
    { provide: ESSAY_REPOSITORY, useClass: PrismaEssayRepository },
    { provide: GENERATED_PROMPT_REPOSITORY, useClass: PrismaGeneratedPromptRepository },
    { provide: CLOCK, useValue: systemClock },
    EssaysUseCase,
    ReviewVersionUseCase,
    GeneratePromptUseCase,
  ],
})
export class WritingLabModule {}
