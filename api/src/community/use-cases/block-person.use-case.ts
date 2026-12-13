import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError, UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { PublicProfiles } from '../../profile';
import type { BlockBody, Ok } from '../dtos/moderation.dto';
import { BLOCK_REPOSITORY, type BlockRepository } from '../interfaces/block.repository';

@Injectable()
export class BlockPersonUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(BLOCK_REPOSITORY) private readonly blocks: BlockRepository,
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
  ) {}

  async execute(userId: string, body: BlockBody): Promise<Ok> {
    if (body.userId === userId) {
      throw new UnprocessableError('invalid_block', 'You cannot block yourself');
    }
    return this.database.transaction(async (tx) => {
      const found = await this.publicProfiles.identities(tx, userId, [body.userId]);
      if (!found.has(body.userId)) throw new NotFoundError('Person not found', 'person_not_found');
      await this.blocks.insertIfAbsent(tx, userId, body.userId, this.clock.now());
      return { ok: true };
    });
  }
}
