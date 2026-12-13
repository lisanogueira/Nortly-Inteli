import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { planOverview, type PlanOverview } from '../domain/plan-overview';
import { PlanUsage } from '../plan-usage';

type PriceEnv = Pick<Env, 'PLAN_PRICE_CENTS'>;

@Injectable()
export class GetPlanUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PlanUsage) private readonly planUsage: PlanUsage,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: PriceEnv,
  ) {}

  execute(userId: string): Promise<PlanOverview> {
    return this.database.transaction(async (tx) =>
      planOverview(
        await this.planUsage.snapshot(tx, userId, this.clock.now()),
        this.env.PLAN_PRICE_CENTS,
      ),
    );
  }
}
