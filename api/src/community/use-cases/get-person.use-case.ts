import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { DatabaseService } from '../../database/database.service';
import { PublicProfiles } from '../../profile';
import type { PersonProfile } from '../dtos/people.dto';
import { MentorViews } from '../mentor-views';
import { Moderation } from '../moderation';
import { PersonViews } from '../person-views';

@Injectable()
export class GetPersonUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
    @Inject(MentorViews) private readonly views: MentorViews,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(PersonViews) private readonly personViews: PersonViews,
  ) {}

  execute(userId: string, personId: string): Promise<PersonProfile> {
    return this.database.transaction(async (tx) => {
      const hidden = await this.moderation.hiddenFor(tx, userId);
      const identity = (await this.publicProfiles.identities(tx, userId, [personId])).get(personId);
      if (!identity || hidden.blockedUserIds.has(personId)) {
        throw new NotFoundError('Person not found', 'person_not_found');
      }
      const priv: PersonProfile = { visibility: 'private', id: identity.id, name: identity.name };
      if (!identity.profileVisible) return priv;
      const now = this.clock.now();
      const mentor = await this.views.one(tx, userId, personId, now);
      if (mentor) return { visibility: 'mentor', mentor };
      const person = await this.personViews.one(tx, userId, personId, now);
      return person ? { visibility: 'person', person } : priv;
    });
  }
}
