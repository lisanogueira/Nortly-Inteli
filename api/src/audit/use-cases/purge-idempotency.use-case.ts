import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import {
  IDEMPOTENCY_REPOSITORY,
  type IdempotencyRepository,
} from '../interfaces/idempotency.repository';

const millisecondsPerHour = 3_600_000;

@Injectable()
export class PurgeIdempotencyUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(IDEMPOTENCY_REPOSITORY) private readonly records: IdempotencyRepository,
  ) {}

  execute(at: Date): Promise<number> {
    const cutoff = new Date(
      at.getTime() - productRules.idempotencyRetentionHours * millisecondsPerHour,
    );
    return this.database.transaction((tx) => this.records.deleteCreatedBefore(tx, cutoff));
  }
}
