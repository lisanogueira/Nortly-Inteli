import { Inject, Injectable } from '@nestjs/common';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { careerChoices } from '../domain/career-choices';
import type { TrailCareers } from '../dtos/trail.dto';
import { Trails } from '../trails';

@Injectable()
export class ListTrailCareersUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
  ) {}

  execute(userId: string): Promise<TrailCareers> {
    return this.database.transaction(async (tx) => {
      const { career } = await this.trails.require(tx, userId);
      const careers = await this.content.listCareers(tx);
      const progress = await this.trails.progressOf(tx, userId);
      return { careers: careerChoices(careers, career.id, progress) };
    });
  }
}
