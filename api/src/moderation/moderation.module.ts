import { Module } from '@nestjs/common';
import { MODERATION_CASE_REPOSITORY } from './interfaces/moderation-case.repository';
import { ModerationCaseDecisions } from './moderation-case-decisions';
import { ModerationCases } from './moderation-cases';
import { PrismaModerationCaseRepository } from './repositories/prisma-moderation-case.repository';
import { PurgeEvidenceUseCase } from './use-cases/purge-evidence.use-case';

@Module({
  providers: [
    { provide: MODERATION_CASE_REPOSITORY, useClass: PrismaModerationCaseRepository },
    ModerationCases,
    ModerationCaseDecisions,
    PurgeEvidenceUseCase,
  ],
  exports: [ModerationCases, ModerationCaseDecisions, PurgeEvidenceUseCase],
})
export class ModerationModule {}
