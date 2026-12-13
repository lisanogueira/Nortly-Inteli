import { Inject, Injectable } from '@nestjs/common';
import { PlanUsage } from '../../billing';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { usageView, type AiUsageView } from '../domain/usage-view';

@Injectable()
export class GetAiUsageUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(CLOCK) private readonly clock: Clock,
  ) {}

  execute(userId: string): Promise<AiUsageView> {
    return this.database.transaction(async (tx) =>
      usageView(await this.planUsage.snapshot(tx, userId, this.clock.now())),
    );
  }
}
