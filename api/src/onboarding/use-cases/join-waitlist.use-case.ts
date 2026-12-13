import { Inject, Injectable } from '@nestjs/common';
import { ConflictError, NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { newId } from '../../common/ids';
import { CONTENT_REPOSITORY, type ContentRepository } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { WAITLIST_REPOSITORY, type WaitlistRepository } from '../interfaces/waitlist.repository';

@Injectable()
export class JoinWaitlistUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(CONTENT_REPOSITORY) private readonly content: ContentRepository,
    @Inject(WAITLIST_REPOSITORY) private readonly waitlist: WaitlistRepository,
  ) {}

  execute(careerId: string, userId: string | null): Promise<void> {
    return this.database.transaction(async (tx) => {
      const career = await this.content.findCareer(tx, careerId);
      if (!career) throw new NotFoundError('Career not found', 'career_not_found');
      if (career.published) {
        throw new ConflictError('career_published', 'The career is already published');
      }
      if (userId === null) return;
      await this.waitlist.add(tx, { id: newId(), careerId, userId, createdAt: this.clock.now() });
    });
  }
}
