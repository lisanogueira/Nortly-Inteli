import type { IconName } from '@/shared/ui/icon-registry';
import type { Sticker, StickerGroup, StickerId } from '../interfaces/album.interface';
import { stickerIdSchema } from '../schemas/album.schema';

export type StickerCta = 'trail' | 'simulado' | 'community' | 'rooms' | 'resume' | 'interview';

export const stickerIcons: Record<StickerId, IconName> = {
  welcome: 'gift',
  'first-day': 'sun',
  'fire-week': 'flame',
  'full-month': 'calendar',
  'first-task': 'check',
  'first-try': 'bolt',
  'stage-closed': 'trophy',
  'in-group': 'users',
  'first-post': 'chat',
  'first-simulado': 'timer',
  resume: 'document',
  interview: 'microphone',
  'trail-complete': 'star',
};

export const stickerCtas: Record<StickerId, StickerCta> = {
  welcome: 'trail',
  'first-day': 'trail',
  'fire-week': 'trail',
  'full-month': 'trail',
  'first-task': 'trail',
  'first-try': 'trail',
  'stage-closed': 'trail',
  'in-group': 'rooms',
  'first-post': 'community',
  'first-simulado': 'simulado',
  resume: 'resume',
  interview: 'interview',
  'trail-complete': 'trail',
};

export type StickerRarity = 'common' | 'rare' | 'ultra';

export const stickerRarity: Record<StickerId, StickerRarity> = {
  welcome: 'common',
  'first-day': 'common',
  'fire-week': 'rare',
  'full-month': 'ultra',
  'first-task': 'common',
  'first-try': 'rare',
  'stage-closed': 'rare',
  'in-group': 'common',
  'first-post': 'common',
  'first-simulado': 'rare',
  resume: 'rare',
  interview: 'rare',
  'trail-complete': 'ultra',
};

export const rarityStars: Record<StickerRarity, number> = { common: 1, rare: 2, ultra: 3 };

export const stickerGroups: Record<StickerId, StickerGroup> = {
  welcome: 'habit',
  'first-day': 'habit',
  'fire-week': 'habit',
  'full-month': 'habit',
  'first-task': 'study',
  'first-try': 'study',
  'stage-closed': 'study',
  'in-group': 'community',
  'first-post': 'community',
  'first-simulado': 'study',
  resume: 'ai',
  interview: 'ai',
  'trail-complete': 'ai',
};

export const groupIcons: Record<StickerGroup, IconName> = {
  habit: 'flame',
  study: 'book',
  community: 'users',
  ai: 'sparkle',
};

export interface GroupTone {
  frame: string;
  tint: string;
  deep: string;
  ray: string;
}

export const groupTones: Record<StickerGroup, GroupTone> = {
  habit: {
    frame: 'bg-brasa',
    tint: 'bg-brasa-tint',
    deep: 'text-brasa-deep',
    ray: 'var(--color-brasa)',
  },
  study: {
    frame: 'bg-teal',
    tint: 'bg-teal-tint',
    deep: 'text-teal-deep',
    ray: 'var(--color-teal)',
  },
  community: {
    frame: 'bg-violet',
    tint: 'bg-violet-tint',
    deep: 'text-violet-deep',
    ray: 'var(--color-violet)',
  },
  ai: { frame: 'bg-azul', tint: 'bg-azul-tint', deep: 'text-azul-deep', ray: 'var(--color-azul)' },
};

export const ultraTone: GroupTone = {
  frame: 'bg-ouro',
  tint: 'bg-ouro-tint',
  deep: 'text-ouro-deep',
  ray: 'var(--color-ouro)',
};

export function toneFor(sticker: Pick<Sticker, 'id' | 'group'>): GroupTone {
  return stickerRarity[sticker.id] === 'ultra' ? ultraTone : groupTones[sticker.group];
}

export function stickerNumber(id: StickerId): number {
  return stickerIdSchema.options.indexOf(id) + 1;
}

export const stickerTotal = stickerIdSchema.options.length;

export function unlockedSticker(id: StickerId): Sticker {
  return { id, group: stickerGroups[id], unlocked: true, isNew: false };
}
