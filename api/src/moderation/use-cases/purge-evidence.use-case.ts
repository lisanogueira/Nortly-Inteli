import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { ModerationCases } from '../moderation-cases';

@Injectable()
export class PurgeEvidenceUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'purgeEvidence'>,
  ) {}

  execute(at: Date): Promise<number> {
    return this.database.transaction((tx) => this.cases.purgeEvidence(tx, at));
  }
}
