import { Inject, Injectable } from '@nestjs/common';
import { AppError } from '../common/app-error';
import type { Tx } from '../database/tx';
import {
  CONNECTION_PROVIDER,
  type ConnectionKind,
  type ConnectionProvider,
} from './interfaces/connection-provider';
import {
  PROFILE_REPOSITORY,
  type ProfileConnections,
  type ProfileRecord,
  type ProfileRepository,
} from './interfaces/profile.repository';

const displayFlag = { linkedin: 'showLinkedin', github: 'showGithub' } as const;

@Injectable()
export class Profiles {
  constructor(
    @Inject(PROFILE_REPOSITORY) private readonly profiles: ProfileRepository,
    @Inject(CONNECTION_PROVIDER) private readonly provider: ConnectionProvider,
  ) {}

  find(tx: Tx, userId: string): Promise<ProfileRecord> {
    return this.profiles.find(tx, userId);
  }

  findMany(tx: Tx, userIds: readonly string[]): Promise<Map<string, ProfileRecord>> {
    return this.profiles.findMany(tx, userIds);
  }

  async connect(
    tx: Tx,
    user: { id: string; name: string },
    kind: ConnectionKind,
    handle?: string,
  ): Promise<ProfileConnections> {
    if (!this.provider.availableFor(kind)) {
      throw new AppError(503, 'connections_unavailable', 'Account connections are not available');
    }
    const existing = (await this.profiles.find(tx, user.id)).connections;
    if (existing[kind] && handle === undefined) return existing;
    const connected = await this.provider.connect(kind, user, handle);
    const saved = await this.profiles.saveConnection(tx, user.id, kind, connected);
    await this.profiles.savePrivacy(tx, user.id, { [displayFlag[kind]]: true });
    return saved;
  }

  setConnection(
    tx: Tx,
    userId: string,
    kind: ConnectionKind,
    handle: string,
  ): Promise<ProfileConnections> {
    return this.profiles.saveConnection(tx, userId, kind, handle);
  }
}
