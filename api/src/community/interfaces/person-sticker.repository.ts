import type { Tx } from '../../database/tx';

export interface PersonSticker {
  id: string;
  unlockedAt: Date;
}

export interface PersonStickerRepository {
  unlockedOf(tx: Tx, userId: string): Promise<PersonSticker[]>;
}

export const PERSON_STICKER_REPOSITORY = Symbol('PERSON_STICKER_REPOSITORY');
