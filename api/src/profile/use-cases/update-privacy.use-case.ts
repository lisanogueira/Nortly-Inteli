import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { definedPrivacy } from '../domain/privacy';
import type { PrivacyPatch } from '../dtos/profile.dto';
import {
  PROFILE_REPOSITORY,
  type PrivacySettings,
  type ProfileRepository,
} from '../interfaces/profile.repository';

@Injectable()
export class UpdatePrivacyUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
  ) {}

  execute(userId: string, patch: PrivacyPatch): Promise<PrivacySettings> {
    return this.database.transaction((tx) =>
      this.profiles.savePrivacy(tx, userId, definedPrivacy(patch)),
    );
  }
}
