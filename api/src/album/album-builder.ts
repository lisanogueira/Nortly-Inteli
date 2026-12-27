import { Inject, Injectable } from '@nestjs/common';
import { USER_REPOSITORY, type UserRepository } from '../auth';
import type { Tx } from '../database/tx';
import { StudyDays } from '../progress';
import { SimuladoFacts } from '../simulado';
import { Trails } from '../trail';
import {
  stickerGroups,
  stickerIds,
  revokedBy,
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
    @Inject(STICKER_UNLOCK_REPOSITORY) private readonly unlocks: StickerUnlockRepository,
    @Inject(COMMUNITY_FACTS_READER) private readonly community: CommunityFactsReader,
    @Inject(AI_USAGE_FACTS_READER) private readonly ai: AiUsageFactsReader,
    @Inject(SimuladoFacts) private readonly simulado: Pick<SimuladoFacts, 'hasFinished'>,
  ) {}

  async sync(tx: Tx, userId: string, at: Date): Promise<Album> {
    const facts = await this.factsOf(tx, userId, at);
    const listed = await this.unlocks.list(tx, userId);
    const revoked = revokedBy(
      facts,
      listed.map((row) => row.stickerId),
    );
    if (revoked.length > 0) await this.unlocks.removeMany(tx, userId, revoked);
    const stored = listed.filter((row) => !revoked.some((id) => id === row.stickerId));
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
    const attempted = [...(await this.trails.progressOf(tx, userId)).values()];
    return {
      onboardingCompleted: user?.onboardingCompletedAt != null,
      hasStudyDay: streak.record > 0,
      bestStreak: streak.record,
      completedTask: attempted.some((progress) => progress.passed),
      perfectQuiz: attempted.some((progress) => progress.perfect),
      finishedSimulado: await this.simulado.hasFinished(tx, userId),
      ...achievements,
      ...community,
      ...ai,
    };
  }
}
