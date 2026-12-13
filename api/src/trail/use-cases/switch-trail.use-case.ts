import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { productRules } from '../../config/product-rules';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { trailView } from '../domain/trail-view';
import type { Trail } from '../dtos/trail.dto';
import {
  ENROLLMENT_REPOSITORY,
  type EnrollmentRepository,
} from '../interfaces/enrollment.repository';
import { Trails } from '../trails';

@Injectable()
export class SwitchTrailUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(ENROLLMENT_REPOSITORY) private readonly enrollments: EnrollmentRepository,
  ) {}

  execute(userId: string, careerId: string): Promise<Trail> {
    return this.database.transaction(async (tx) => {
      await this.enrollments.lock(tx, userId);
      const current = await this.trails.require(tx, userId);
      if (current.career.id === careerId) return this.view(current);
      const target = await this.content.findCareer(tx, careerId);
      if (!target?.published || target.revisionId === null) {
        throw new NotFoundError('Career not found', 'career_not_found');
      }
      await this.enrollments.switchCareer(tx, userId, careerId);
      return this.view(await this.trails.require(tx, userId));
    });
  }

  private view({ career, state }: Awaited<ReturnType<Trails['require']>>): Trail {
    return trailView(career, state, productRules.stageCompletedBonusXp);
  }
}
