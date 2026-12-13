import { Controller, Get } from '@nestjs/common';
import { Public } from '../../common/public.decorator';
import { CheckReadinessUseCase, type ReadinessStatus } from '../use-cases/check-readiness.use-case';

interface HealthStatus {
  status: 'ok';
}

@Controller('health')
export class HealthController {
  constructor(private readonly checkReadiness: CheckReadinessUseCase) {}

  @Public()
  @Get()
  health(): HealthStatus {
    return { status: 'ok' };
  }

  @Public()
  @Get('ready')
  ready(): Promise<ReadinessStatus> {
    return this.checkReadiness.execute();
  }
}
