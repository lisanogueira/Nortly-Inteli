import { Module } from '@nestjs/common';
import { HealthController } from './controllers/health.controller';
import { CheckReadinessUseCase } from './use-cases/check-readiness.use-case';

@Module({ controllers: [HealthController], providers: [CheckReadinessUseCase] })
export class HealthModule {}
