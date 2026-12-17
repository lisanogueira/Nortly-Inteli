import { defaultPrivacy } from '../../src/profile/domain/privacy';
import type { ConnectionKind } from '../../src/profile/interfaces/connection-provider';
import type {
  PrivacySettings,
  ProfileConnections,
  ProfileRecord,
  ProfileRepository,
} from '../../src/profile/interfaces/profile.repository';

const connectionFlag = { linkedin: 'showLinkedin', github: 'showGithub' } as const;

export class FakeProfileRepository implements ProfileRepository {
  readonly records = new Map<string, ProfileRecord>();
  readonly avatarKeys = new Map<string, string>();
  readonly calls: string[] = [];

  find(_tx: unknown, userId: string): Promise<ProfileRecord> {
    return Promise.resolve(structuredClone(this.recordOf(userId)));
  }

  findMany(_tx: unknown, userIds: readonly string[]): Promise<Map<string, ProfileRecord>> {
    return Promise.resolve(new Map(userIds.map((id) => [id, structuredClone(this.recordOf(id))])));
  }

  savePrivacy(
    _tx: unknown,
    userId: string,
    patch: Partial<PrivacySettings>,
  ): Promise<PrivacySettings> {
    const record = this.recordOf(userId);
    record.privacy = { ...record.privacy, ...patch };
    return Promise.resolve({ ...record.privacy });
  }

  saveAbout(
    _tx: unknown,
    userId: string,
    about: { situation: string; jobTitle: string; targetCourse?: string | null },
  ): Promise<void> {
    Object.assign(this.recordOf(userId), about);
    return Promise.resolve();
  }

  lockAvatar(): Promise<void> {
    this.calls.push('lockAvatar');
    return Promise.resolve();
  }

  findAvatarKey(_tx: unknown, userId: string): Promise<string | null> {
    this.calls.push('findAvatarKey');
    return Promise.resolve(this.avatarKeys.get(userId) ?? null);
  }

  saveAvatarKey(_tx: unknown, userId: string, key: string | null): Promise<void> {
    this.calls.push('saveAvatarKey');
    if (key === null) this.avatarKeys.delete(userId);
    else this.avatarKeys.set(userId, key);
    return Promise.resolve();
  }

  saveConnection(
    _tx: unknown,
    userId: string,
    kind: ConnectionKind,
    handle: string | null,
  ): Promise<ProfileConnections> {
    const record = this.recordOf(userId);
    record.connections = { ...record.connections, [kind]: handle };
    if (handle === null) record.privacy = { ...record.privacy, [connectionFlag[kind]]: false };
    return Promise.resolve({ ...record.connections });
  }

  private recordOf(userId: string): ProfileRecord {
    const existing = this.records.get(userId);
    if (existing) return existing;
    const created: ProfileRecord = {
      userId,
      privacy: { ...defaultPrivacy },
      situation: null,
      jobTitle: '',
      targetCourse: null,
      connections: { linkedin: null, github: null },
    };
    this.records.set(userId, created);
    return created;
  }
}
