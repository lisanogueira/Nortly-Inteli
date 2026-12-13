import type { Tx } from '../../database/tx';
import type { PrivacySettings } from './profile.repository';

export interface IdentityFacts {
  id: string;
  name: string;
  careerId: string | null;
  avatarKey: string | null;
  privacy: PrivacySettings;
}

export interface PublicIdentityRepository {
  facts(tx: Tx, userIds: readonly string[]): Promise<IdentityFacts[]>;
}

export const PUBLIC_IDENTITY_REPOSITORY = Symbol('PUBLIC_IDENTITY_REPOSITORY');
