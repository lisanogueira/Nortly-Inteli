import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { parseConnectionKind } from '../domain/connection-kind';
import {
  PROFILE_REPOSITORY,
  type ProfileConnections,
  type ProfileRepository,
} from '../interfaces/profile.repository';

@Injectable()
export class DisconnectProviderUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
  ) {}

  async execute(userId: string, provider: string): Promise<ProfileConnections> {
    const kind = parseConnectionKind(provider);
    if (!kind) throw new NotFoundError('Unknown provider');
    return this.database.transaction((tx) => this.profiles.saveConnection(tx, userId, kind, null));
  }
}
