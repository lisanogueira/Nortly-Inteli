import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { PostPublisher } from '../../community';
import { DatabaseService } from '../../database/database.service';
import { AlbumBuilder } from '../album-builder';
import { isStickerId } from '../domain/stickers';
import type { ShareResult } from '../dtos/album.dto';

@Injectable()
export class ShareStickerUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AlbumBuilder) private readonly builder: AlbumBuilder,
    @Inject(PostPublisher) private readonly publisher: PostPublisher,
  ) {}

  execute(userId: string, stickerId: string, text: string): Promise<ShareResult> {
    return this.database.transaction(async (tx) => {
      if (!isStickerId(stickerId)) {
        throw new NotFoundError('Sticker not found', 'sticker_not_found');
      }
      const now = this.clock.now();
      const album = await this.builder.sync(tx, userId, now);
      if (!album.stickers.some((sticker) => sticker.id === stickerId && sticker.unlocked)) {
        throw new ConflictError('sticker_locked', 'The sticker is still locked');
      }
      const postId = await this.publisher.publish(
        tx,
        userId,
        { text, tag: 'conquista', stickerId },
        now,
      );
      return { postId };
    });
  }
}
