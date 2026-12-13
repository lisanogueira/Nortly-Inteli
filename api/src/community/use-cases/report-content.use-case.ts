import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { ModerationCases } from '../../moderation';
import type { Ok, ReportBody } from '../dtos/moderation.dto';
import { REPORT_REPOSITORY, type ReportRepository } from '../interfaces/report.repository';

@Injectable()
export class ReportContentUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(REPORT_REPOSITORY) private readonly reports: ReportRepository,
    @Inject(ModerationCases) private readonly cases: Pick<ModerationCases, 'open'>,
  ) {}

  execute(userId: string, body: ReportBody): Promise<Ok> {
    return this.database.transaction(async (tx) => {
      const target = await this.reports.describeTarget(tx, body.targetType, body.targetId);
      if (!target) throw new NotFoundError('Report target not found', 'target_not_found');
      const at = this.clock.now();
      const inserted = await this.reports.insertIfAbsent(tx, {
        id: newId(),
        reporterId: userId,
        targetType: body.targetType,
        targetId: body.targetId,
        reason: body.reason,
        createdAt: at,
      });
      if (inserted) {
        await this.cases.open(
          tx,
          {
            target: { type: body.targetType, id: body.targetId },
            authorId: target.authorId,
            reason: body.reason,
            evidence: {
              excerpt: target.excerpt?.slice(0, productRules.postMaxLength) ?? null,
              createdAt: target.createdAt?.toISOString() ?? null,
              authorName: target.authorName,
              context: target.context,
            },
          },
          at,
        );
      }
      return { ok: true };
    });
  }
}
