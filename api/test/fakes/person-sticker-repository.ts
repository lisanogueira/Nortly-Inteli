import type {
  PersonSticker,
  PersonStickerRepository,
} from '../../src/community/interfaces/person-sticker.repository';

export class FakePersonStickerRepository implements PersonStickerRepository {
  readonly unlocked = new Map<string, PersonSticker[]>();

  add(userId: string, sticker: PersonSticker): void {
    this.unlocked.set(userId, [...(this.unlocked.get(userId) ?? []), sticker]);
  }

  unlockedOf(_tx: unknown, userId: string): Promise<PersonSticker[]> {
    const rows = [...(this.unlocked.get(userId) ?? [])];
    return Promise.resolve(
      rows.sort((left, right) => left.unlockedAt.getTime() - right.unlockedAt.getTime()),
    );
  }
}
