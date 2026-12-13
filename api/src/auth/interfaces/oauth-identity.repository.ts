import type { Tx } from '../../database/tx';
import type { OAuthProviderName } from './oauth-provider';

export interface NewOAuthIdentity {
  id: string;
  userId: string;
  provider: OAuthProviderName;
  subject: string;
}

export interface OAuthIdentityRepository {
  findUserId(tx: Tx, provider: OAuthProviderName, subject: string): Promise<string | null>;
  existsForUser(tx: Tx, userId: string, provider: OAuthProviderName): Promise<boolean>;
  link(tx: Tx, identity: NewOAuthIdentity): Promise<void>;
  deleteForUser(tx: Tx, userId: string): Promise<void>;
}

export const OAUTH_IDENTITY_REPOSITORY = Symbol('OAUTH_IDENTITY_REPOSITORY');
