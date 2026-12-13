import { BedrockRuntimeClient } from '@aws-sdk/client-bedrock-runtime';
import { Module } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { CLOCK, systemClock } from '../common/clock';
import { ENV, type Env } from '../config/env';
import { WritingLabController } from './controllers/writing-lab.controller';
import { BEDROCK_CLIENT, type BedrockClient } from './interfaces/bedrock-client';
import { ESSAY_REVIEWER, type EssayReviewer } from './interfaces/essay-reviewer';
import { ESSAY_REPOSITORY } from './interfaces/essay.repository';
import { PrismaEssayRepository } from './repositories/prisma-essay.repository';
import { BedrockEssayReviewer } from './services/bedrock-essay-reviewer';
import { HeuristicEssayReviewer } from './services/heuristic-essay-reviewer';
import { EssaysUseCase } from './use-cases/essays.use-case';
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
    { provide: ESSAY_REPOSITORY, useClass: PrismaEssayRepository },
    { provide: CLOCK, useValue: systemClock },
    EssaysUseCase,
    ReviewVersionUseCase,
  ],
})
export class WritingLabModule {}
