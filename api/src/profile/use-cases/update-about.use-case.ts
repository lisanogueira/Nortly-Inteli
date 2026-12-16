import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Trails } from '../../trail';
import type { AboutBody } from '../dtos/profile.dto';
import { PROFILE_REPOSITORY, type ProfileRepository } from '../interfaces/profile.repository';

@Injectable()
export class UpdateAboutUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
  ) {}

  execute(userId: string, about: AboutBody): Promise<void> {
    return this.database.transaction(async (tx) => {
      await this.trails.require(tx, userId);
      await this.profiles.saveAbout(tx, userId, {
        situation: about.situation,
        jobTitle: about.jobTitle.trim(),
        ...(about.targetCourse === undefined ? {} : { targetCourse: about.targetCourse }),
      });
    });
  }
}
