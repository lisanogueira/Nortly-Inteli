import { mentorLinks, type MentorLink } from './mentor-links';

export interface PersonView {
  id: string;
  name: string;
  avatarUrl: string | null;
  careerId: string | null;
  title: string | null;
  level: number | null;
  streakDays: number | null;
  stickers: { id: string; unlockedAt: string }[];
  links: MentorLink[];
}

export interface PersonViewIdentity {
  id: string;
  name: string;
  careerId: string | null;
  avatarUrl: string | null;
}

export interface PersonViewPrivacy {
  showJobTitle: boolean;
  showLevelStreak: boolean;
  showStickers: boolean;
  showLinkedin: boolean;
  showGithub: boolean;
}

export interface PersonViewFacts {
  jobTitle: string;
  connections: { linkedin: string | null; github: string | null };
  level: number;
  streakDays: number;
  stickers: readonly { id: string; unlockedAt: Date }[];
}

export function personView(
  identity: PersonViewIdentity,
  privacy: PersonViewPrivacy,
  facts: PersonViewFacts,
): PersonView {
  const title = facts.jobTitle.trim();
  return {
    id: identity.id,
    name: identity.name,
    avatarUrl: identity.avatarUrl,
    careerId: identity.careerId,
    title: privacy.showJobTitle && title !== '' ? title : null,
    level: privacy.showLevelStreak ? facts.level : null,
    streakDays: privacy.showLevelStreak ? facts.streakDays : null,
    stickers: privacy.showStickers
      ? facts.stickers.map((sticker) => ({
          id: sticker.id,
          unlockedAt: sticker.unlockedAt.toISOString(),
        }))
      : [],
    links: mentorLinks(facts.connections, privacy),
  };
}
