import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { newId } from '../common/ids';
import type { Tx } from '../database/tx';
import { OBJECT_STORAGE, type ObjectStorage } from '../storage';
import type { AvatarImage } from './domain/avatar-image';
import { PROFILE_REPOSITORY, type ProfileRepository } from './interfaces/profile.repository';

export interface ReplacedAvatar {
  url: string;
  key: string;
  previousKey: string | null;
}

@Injectable()
export class Avatars {
  constructor(
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
    @Inject(OBJECT_STORAGE) private readonly storage: ObjectStorage,
    @Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'warn'>,
  ) {}

  urlOf(key: string): string;
  urlOf(key: string | null): string | null;
  urlOf(key: string | null): string | null {
    return key === null ? null : this.storage.publicUrl(key);
  }

  async ownUrl(tx: Tx, userId: string): Promise<string | null> {
    return this.urlOf(await this.profiles.findAvatarKey(tx, userId));
  }

  async replace(tx: Tx, userId: string, image: AvatarImage, at: Date): Promise<ReplacedAvatar> {
    await this.profiles.lockAvatar(tx, userId);
    const previousKey = await this.profiles.findAvatarKey(tx, userId);
    const key = `avatars/${userId}/${newId()}.${image.extension}`;
    await this.storage.put(key, image.bytes, image.contentType);
    try {
      await this.profiles.saveAvatarKey(tx, userId, key, at);
    } catch (error) {
      await this.discard(key);
      throw error;
    }
    return { url: this.storage.publicUrl(key), key, previousKey };
  }

  async detach(tx: Tx, userId: string): Promise<string | null> {
    const key = await this.profiles.findAvatarKey(tx, userId);
    if (key !== null) await this.profiles.saveAvatarKey(tx, userId, null);
    return key;
  }

  async discard(key: string | null): Promise<void> {
    if (key === null) return;
    try {
      await this.storage.remove(key);
    } catch (error) {
      this.logger.warn({ event: 'avatar_discard_failed', key, error: String(error) });
    }
  }
}
