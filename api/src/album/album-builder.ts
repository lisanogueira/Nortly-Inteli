import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../auth';
import type { Tx } from '../database/tx';
import { StudyDays, XpLedger } from '../progress';
import { Trails } from '../trail';
import {
  stickerGroups,
  stickerIds,
  unlockedBy,
  type Album,
  type StickerFacts,
} from './domain/stickers';
import { AI_USAGE_FACTS_READER, type AiUsageFactsReader } from './interfaces/ai-usage-facts-reader';
import {
  COMMUNITY_FACTS_READER,
  type CommunityFactsReader,
} from './interfaces/community-facts-reader';
import {
  STICKER_UNLOCK_REPOSITORY,
  type StickerUnlockRepository,
} from './interfaces/sticker-unlock.repository';

@Injectable()
export class AlbumBuilder {
  constructor(
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(Trails) private readonly trails: Trails,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(STICKER_UNLOCK_REPOSITORY) private readonly unlocks: StickerUnlockRepository,
    @Inject(COMMUNITY_FACTS_READER) private readonly community: CommunityFactsReader,
    @Inject(AI_USAGE_FACTS_READER) private readonly ai: AiUsageFactsReader,
  ) {}

  async sync(tx: Tx, userId: string, at: Date): Promise<Album> {
    const facts = await this.factsOf(tx, userId, at);
    const stored = await this.unlocks.list(tx, userId);
    const known = new Set(stored.map((row) => row.stickerId));
    const fresh = stickerIds.filter((id) => unlockedBy(facts).has(id) && !known.has(id));
    if (fresh.length > 0) await this.unlocks.insertMany(tx, userId, fresh, at);
    const rows = new Map(stored.map((row) => [row.stickerId, row.seenAt]));
    for (const id of fresh) rows.set(id, null);
    const stickers = stickerIds.map((id) => ({
      id,
      group: stickerGroups[id],
      unlocked: rows.has(id),
      isNew: rows.has(id) && rows.get(id) === null,
    }));
    return {
      stickers,
      unlockedCount: stickers.filter((sticker) => sticker.unlocked).length,
      total: stickers.length,
    };
  }

  private async factsOf(tx: Tx, userId: string, at: Date): Promise<StickerFacts> {
    const user = await this.users.findById(tx, userId);
    const streak = await this.studyDays.streak(tx, userId, at);
    const community = await this.community.factsOf(tx, userId);
    const ai = await this.ai.factsOf(tx, userId);
    const achievements = await this.trails.achievementsOf(tx, userId);
    const closedStage = await this.ledger.hasAwarded(tx, userId, 'stage');
    const attempted = [...(await this.trails.progressOf(tx, userId)).values()];
    return {
      onboardingCompleted: user?.onboardingCompletedAt != null,
      hasStudyDay: streak.record > 0,
      bestStreak: streak.record,
      completedTask: attempted.some((progress) => progress.passed),
      perfectQuiz: attempted.some((progress) => progress.perfect),
      closedStage,
      ...achievements,
      ...community,
      ...ai,
    };
  }
}
