import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { ModerationCases, topReason } from '../../moderation';
import { caseListItemView } from '../domain/case-views';
import type { CaseList, CaseListQuery } from '../dtos/admin-case.dto';

@Injectable()
export class ListCasesUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'list'>,
  ) {}

  async execute(query: CaseListQuery): Promise<CaseList> {
    const page = await this.database.transaction((tx) =>
      this.cases.list(
        tx,
        {
          status: query.status ?? null,
          targetType: query.targetType ?? null,
          overdue: query.overdue,
          cursor: query.cursor ?? null,
          limit: query.limit,
        },
        this.clock.now(),
      ),
    );
    return {
      items: page.items.map((record) => caseListItemView(record, topReason(record.reasons))),
      nextCursor: page.nextCursor,
    };
  }
}
