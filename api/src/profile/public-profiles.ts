import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { Avatars } from './avatars';
import { publicIdentity, type PublicIdentity } from './domain/privacy';
import type { PrivacySettings } from './interfaces/profile.repository';
import {
  PUBLIC_IDENTITY_REPOSITORY,
  type PublicIdentityRepository,
} from './interfaces/public-identity.repository';

@Injectable()
export class PublicProfiles {
  constructor(
    @Inject(PUBLIC_IDENTITY_REPOSITORY) private readonly repository: PublicIdentityRepository,
    @Inject(Avatars) private readonly avatars: Avatars,
  ) {}

  async identities(
    tx: Tx,
    viewerId: string,
    userIds: readonly string[],
  ): Promise<Map<string, PublicIdentity>> {
    const facts = await this.repository.facts(tx, [...new Set(userIds)]);
    return new Map(
      facts.map((fact) => [
        fact.id,
        publicIdentity(fact, viewerId, (key) => this.avatars.urlOf(key)),
      ]),
    );
  }

  async privacyOf(tx: Tx, userIds: readonly string[]): Promise<Map<string, PrivacySettings>> {
    const facts = await this.repository.facts(tx, [...new Set(userIds)]);
    return new Map(facts.map((fact) => [fact.id, fact.privacy]));
  }
}
