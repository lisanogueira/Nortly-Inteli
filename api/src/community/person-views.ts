import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { Profiles, PublicProfiles, defaultPrivacy } from '../profile';
import { StudyDays, XpLedger } from '../progress';
import { personView, type PersonView } from './domain/person-view';
import {
  PERSON_STICKER_REPOSITORY,
  type PersonStickerRepository,
} from './interfaces/person-sticker.repository';

@Injectable()
export class PersonViews {
  constructor(
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
    @Inject(PERSON_STICKER_REPOSITORY) private readonly stickers: PersonStickerRepository,
  ) {}

  async one(tx: Tx, viewerId: string, personId: string, at: Date): Promise<PersonView | null> {
    const identity = (await this.publicProfiles.identities(tx, viewerId, [personId])).get(personId);
    if (!identity?.profileVisible) return null;
    const privacies = await this.publicProfiles.privacyOf(tx, [personId]);
    const privacy =
      personId === viewerId ? defaultPrivacy : (privacies.get(personId) ?? defaultPrivacy);
    const profile = await this.profiles.find(tx, personId);
    const totals = await this.ledger.totals(tx, personId, at);
    const streak = await this.studyDays.streak(tx, personId, at);
    const stickers = await this.stickers.unlockedOf(tx, personId);
    return personView(identity, privacy, {
      jobTitle: profile.jobTitle,
      connections: profile.connections,
      level: totals.level.level,
      streakDays: streak.current,
      stickers,
    });
  }
}
