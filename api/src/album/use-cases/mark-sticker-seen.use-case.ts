import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { AlbumBuilder } from '../album-builder';
import { isStickerId } from '../domain/stickers';
import type { Album } from '../dtos/album.dto';
import {
  STICKER_UNLOCK_REPOSITORY,
  type StickerUnlockRepository,
} from '../interfaces/sticker-unlock.repository';

@Injectable()
export class MarkStickerSeenUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AlbumBuilder) private readonly builder: AlbumBuilder,
    @Inject(STICKER_UNLOCK_REPOSITORY) private readonly unlocks: StickerUnlockRepository,
  ) {}

  execute(userId: string, stickerId: string): Promise<Album> {
    return this.database.transaction(async (tx) => {
      if (!isStickerId(stickerId)) {
        throw new NotFoundError('Sticker not found', 'sticker_not_found');
      }
      const now = this.clock.now();
      await this.builder.sync(tx, userId, now);
      await this.unlocks.markSeen(tx, userId, stickerId, now);
      return this.builder.sync(tx, userId, now);
    });
  }
}
