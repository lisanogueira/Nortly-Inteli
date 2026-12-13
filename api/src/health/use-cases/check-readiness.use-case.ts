import { HttpStatus, Inject, Injectable } from '@nestjs/common';
import { AppError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';

export interface ReadinessStatus {
  status: 'ready';
}

@Injectable()
export class CheckReadinessUseCase {
  constructor(@Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'ping'>) {}

  async execute(): Promise<ReadinessStatus> {
    try {
      await this.database.ping();
    } catch (error) {
      const notReady = new AppError(
        HttpStatus.SERVICE_UNAVAILABLE,
        'not_ready',
        'Database is not ready',
      );
      notReady.cause = error;
      throw notReady;
    }
    return { status: 'ready' };
  }
}
