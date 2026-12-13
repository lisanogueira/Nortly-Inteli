import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import { Avatars } from '../avatars';
import type { AvatarView } from '../dtos/profile.dto';

@Injectable()
export class RemoveAvatarUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(Avatars) private readonly avatars: Avatars,
  ) {}

  async execute(userId: string): Promise<AvatarView> {
    const previousKey = await this.database.transaction((tx) => this.avatars.detach(tx, userId));
    await this.avatars.discard(previousKey);
    return { avatarUrl: null };
  }
}
