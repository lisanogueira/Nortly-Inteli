import { Inject, Injectable } from '@nestjs/common';
import { UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { Avatars } from '../avatars';
import { parseAvatarDataUrl } from '../domain/avatar-image';
import type { AvatarView } from '../dtos/profile.dto';

@Injectable()
export class SetAvatarUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(Avatars) private readonly avatars: Avatars,
  ) {}

  async execute(userId: string, image: string): Promise<AvatarView> {
    const parsed = parseAvatarDataUrl(image);
    if (!parsed) throw new UnprocessableError('invalid_avatar', 'Invalid image');
    let createdKey: string | null = null;
    try {
      const replaced = await this.database.transaction(async (tx) => {
        const result = await this.avatars.replace(tx, userId, parsed, this.clock.now());
        createdKey = result.key;
        return result;
      });
      await this.avatars.discard(replaced.previousKey);
      return { avatarUrl: replaced.url };
    } catch (error) {
      await this.avatars.discard(createdKey);
      throw error;
    }
  }
}
