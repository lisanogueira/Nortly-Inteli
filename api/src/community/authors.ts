import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { Mentors } from '../mentorship';
import { PublicProfiles } from '../profile';
import type { AuthorFacts } from './domain/post-view';

export type AuthorView = AuthorFacts;

@Injectable()
export class Authors {
  constructor(
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
    @Inject(Mentors) private readonly mentors: Mentors,
  ) {}

  async viewsFor(
    tx: Tx,
    viewerId: string,
    userIds: readonly string[],
  ): Promise<Map<string, AuthorView>> {
    const identities = await this.publicProfiles.identities(tx, viewerId, userIds);
    const mentorIds = await this.mentors.verifiedAmong(tx, [...identities.keys()]);
    return new Map(
      [...identities.values()].map((identity) => [
        identity.id,
        {
          id: identity.id,
          name: identity.name,
          isMentor: mentorIds.has(identity.id),
          isMe: identity.id === viewerId,
          careerId: identity.careerId,
          avatarUrl: identity.avatarUrl,
        },
      ]),
    );
  }
}
