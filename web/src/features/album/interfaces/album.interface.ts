export type StickerGroup = 'habit' | 'study' | 'community' | 'ai';

export type StickerId =
  | 'welcome'
  | 'first-day'
  | 'fire-week'
  | 'full-month'
  | 'first-task'
  | 'first-try'
  | 'stage-closed'
  | 'in-group'
  | 'first-post'
  | 'first-simulado'
  | 'resume'
  | 'interview'
  | 'trail-complete';

export interface Sticker {
  id: StickerId;
  group: StickerGroup;
  unlocked: boolean;
  isNew: boolean;
}

export interface Album {
  stickers: Sticker[];
  unlockedCount: number;
  total: number;
}
