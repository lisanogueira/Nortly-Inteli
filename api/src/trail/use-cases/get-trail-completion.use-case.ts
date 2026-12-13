import { Inject, Injectable } from '@nestjs/common';
import { ConflictError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import type { TrailCompletion } from '../dtos/trail.dto';
import { Trails } from '../trails';

@Injectable()
export class GetTrailCompletionUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
  ) {}

  execute(userId: string): Promise<TrailCompletion> {
    return this.database.transaction(async (tx) => {
      const { career, state } = await this.trails.require(tx, userId);
      if (!state.completed) {
        throw new ConflictError('trail_not_completed', 'The trail is not completed yet');
      }
      return {
        career: { id: career.id, name: career.name },
        stagesCount: career.stages.length,
        tasksCount: career.stages.reduce((sum, stage) => sum + stage.tasks.length, 0),
      };
    });
  }
}
