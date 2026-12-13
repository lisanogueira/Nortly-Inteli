import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { trailView } from '../domain/trail-view';
import type { Trail } from '../dtos/trail.dto';
import { Trails } from '../trails';

@Injectable()
export class GetTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
  ) {}

  execute(userId: string): Promise<Trail> {
    return this.database.transaction(async (tx) => {
      const { career, state } = await this.trails.require(tx, userId);
      return trailView(career, state, productRules.stageCompletedBonusXp);
    });
  }
}
