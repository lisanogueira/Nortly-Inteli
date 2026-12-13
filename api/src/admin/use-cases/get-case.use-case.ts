import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { CaseDetails } from '../case-details';
import type { CaseDetail } from '../dtos/admin-case.dto';

@Injectable()
export class GetCaseUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CaseDetails) private readonly details: Pick<CaseDetails, 'load'>,
  ) {}

  execute(caseId: string): Promise<CaseDetail> {
    return this.database.transaction((tx) => this.details.load(tx, caseId, this.clock.now()));
  }
}
