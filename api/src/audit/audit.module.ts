import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { AuditTrail } from './audit-trail';
import { IdempotencyLedger } from './idempotency-ledger';
import { AUDIT_REPOSITORY } from './interfaces/audit.repository';
import { IDEMPOTENCY_REPOSITORY } from './interfaces/idempotency.repository';
import { PrismaAuditRepository } from './repositories/prisma-audit.repository';
import { PrismaIdempotencyRepository } from './repositories/prisma-idempotency.repository';
import { PurgeAuditUseCase } from './use-cases/purge-audit.use-case';
import { PurgeIdempotencyUseCase } from './use-cases/purge-idempotency.use-case';

@Module({
  providers: [
    { provide: AUDIT_REPOSITORY, useClass: PrismaAuditRepository },
    { provide: IDEMPOTENCY_REPOSITORY, useClass: PrismaIdempotencyRepository },
    { provide: CLOCK, useValue: systemClock },
    AuditTrail,
    IdempotencyLedger,
    PurgeIdempotencyUseCase,
    PurgeAuditUseCase,
  ],
  exports: [AuditTrail, IdempotencyLedger, PurgeIdempotencyUseCase, PurgeAuditUseCase],
})
export class AuditModule {}
