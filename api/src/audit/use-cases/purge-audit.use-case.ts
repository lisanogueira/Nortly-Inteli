import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { AUDIT_REPOSITORY, type AuditRepository } from '../interfaces/audit.repository';

const millisecondsPerDay = 86_400_000;

@Injectable()
export class PurgeAuditUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(AUDIT_REPOSITORY) private readonly events: Pick<AuditRepository, 'deleteBefore'>,
  ) {}

  execute(at: Date): Promise<number> {
    const cutoff = new Date(at.getTime() - productRules.auditRetentionDays * millisecondsPerDay);
    return this.database.transaction((tx) => this.events.deleteBefore(tx, cutoff));
  }
}
