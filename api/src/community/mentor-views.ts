import { Inject, Injectable } from '@nestjs/common';
import type { Tx } from '../database/tx';
import { Mentors, type MentorFacts } from '../mentorship';
import {
  Profiles,
  PublicProfiles,
  defaultPrivacy,
  type ProfileRecord,
  type PublicIdentity,
} from '../profile';
import { StudyDays, XpLedger } from '../progress';
import { mentorLinks, type MentorLink } from './domain/mentor-links';
import {
  MENTOR_DIRECTORY_REPOSITORY,
  type MentorDirectoryRepository,
  type MentorStats,
} from './interfaces/mentor-directory.repository';
import { REPLY_REPOSITORY, type ReplyRepository } from './interfaces/reply.repository';
import { Moderation } from './moderation';

export interface MentorView {
  id: string;
  name: string;
  title: string;
  careerId: string | null;
  avatarUrl: string | null;
  bio: string;
  level: number | null;
  streakDays: number | null;
  links: MentorLink[];
  helpedCount: number;
  trailsPublished: number;
  answers: number;
  recommendations: MentorStats['recommendations'];
}

interface ViewExtra {
  profile: ProfileRecord;
  level: number;
  streakDays: number;
  stats: MentorStats | undefined;
  answers: number;
}

function viewOf(
  fact: MentorFacts,
  identity: PublicIdentity,
  privacy: typeof defaultPrivacy,
  extra: ViewExtra,
): MentorView {
  return {
    id: fact.userId,
    name: identity.name,
    title: privacy.showJobTitle ? extra.profile.jobTitle || fact.jobTitle : '',
    careerId: identity.careerId,
    avatarUrl: identity.avatarUrl,
    bio: fact.bio,
    level: privacy.showLevelStreak ? extra.level : null,
    streakDays: privacy.showLevelStreak ? extra.streakDays : null,
    links: mentorLinks(extra.profile.connections, privacy),
    helpedCount: extra.stats?.helpedCount ?? 0,
    trailsPublished: fact.trailsPublished,
    answers: extra.answers,
    recommendations: extra.stats?.recommendations ?? [],
  };
}

@Injectable()
export class MentorViews {
  constructor(
    @Inject(Mentors) private readonly mentors: Mentors,
    @Inject(PublicProfiles) private readonly publicProfiles: PublicProfiles,
    @Inject(Profiles) private readonly profiles: Profiles,
    @Inject(Moderation) private readonly moderation: Moderation,
    @Inject(XpLedger) private readonly ledger: XpLedger,
    @Inject(StudyDays) private readonly studyDays: StudyDays,
    @Inject(MENTOR_DIRECTORY_REPOSITORY) private readonly directory: MentorDirectoryRepository,
    @Inject(REPLY_REPOSITORY) private readonly replies: ReplyRepository,
  ) {}

  async list(tx: Tx, viewerId: string, at: Date): Promise<MentorView[]> {
    const hidden = await this.moderation.hiddenFor(tx, viewerId);
    const facts = (await this.mentors.listVerified(tx)).filter(
      (mentor) => !hidden.blockedUserIds.has(mentor.userId),
    );
    return this.build(tx, viewerId, facts, at);
  }

  async one(tx: Tx, viewerId: string, mentorId: string, at: Date): Promise<MentorView | null> {
    const fact = await this.mentors.find(tx, mentorId);
    if (!fact) return null;
    const [view] = await this.build(tx, viewerId, [fact], at);
    const identity = (await this.publicProfiles.identities(tx, viewerId, [mentorId])).get(mentorId);
    return view && identity?.profileVisible ? view : null;
  }

  private async build(
    tx: Tx,
    viewerId: string,
    facts: readonly MentorFacts[],
    at: Date,
  ): Promise<MentorView[]> {
    const ids = facts.map((fact) => fact.userId);
    const identities = await this.publicProfiles.identities(tx, viewerId, ids);
    const privacies = await this.publicProfiles.privacyOf(tx, ids);
    const stats = await this.directory.statsOf(tx, ids);
    const answers = await this.replies.countByAuthors(tx, ids);
    const profiles = await this.profiles.findMany(tx, ids);
    const totals = await this.ledger.totalsFor(tx, ids, at);
    const streaks = await this.studyDays.streaksFor(tx, ids, at);
    const views: MentorView[] = [];
    for (const fact of facts) {
      const identity = identities.get(fact.userId);
      const profile = profiles.get(fact.userId);
      const total = totals.get(fact.userId);
      const streak = streaks.get(fact.userId);
      if (!identity || !profile || !total || !streak) continue;
      const privacy = fact.userId === viewerId ? defaultPrivacy : privacies.get(fact.userId);
      views.push(
        viewOf(fact, identity, privacy ?? defaultPrivacy, {
          profile,
          level: total.level.level,
          streakDays: streak.current,
          stats: stats.get(fact.userId),
          answers: answers.get(fact.userId) ?? 0,
        }),
      );
    }
    return views;
  }
}
