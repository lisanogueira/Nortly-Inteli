import type { StickerId } from '@/features/album';
import type { Mentor, ProfileLink } from './mentor.interface';
import type { CareerId } from './post.interface';

export interface PersonSticker {
  id: StickerId;
  unlockedAt: string;
}

export interface Person {
  id: string;
  name: string;
  avatarUrl: string | null;
  careerId: CareerId | null;
  title: string | null;
  level: number | null;
  streakDays: number | null;
  stickers: PersonSticker[];
  links: ProfileLink[];
}

export type PersonProfile =
  | { visibility: 'private'; id: string; name: string }
  | { visibility: 'mentor'; mentor: Mentor }
  | { visibility: 'person'; person: Person };
