import { Inject, Injectable } from '@nestjs/common';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { AlbumBuilder } from '../album-builder';
import type { Album } from '../dtos/album.dto';

@Injectable()
export class GetAlbumUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AlbumBuilder) private readonly builder: AlbumBuilder,
  ) {}

  execute(userId: string): Promise<Album> {
    return this.database.transaction((tx) => this.builder.sync(tx, userId, this.clock.now()));
  }
}
