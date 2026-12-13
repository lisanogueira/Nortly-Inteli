import type {
  NewOAuthIdentity,
  OAuthIdentityRepository,
} from '../../src/auth/interfaces/oauth-identity.repository';
import type { OAuthProviderName } from '../../src/auth/interfaces/oauth-provider';

export class FakeOAuthIdentityRepository implements OAuthIdentityRepository {
  readonly identities: NewOAuthIdentity[] = [];

  findUserId(_tx: unknown, provider: OAuthProviderName, subject: string): Promise<string | null> {
    const found = this.identities.find(
      (identity) => identity.provider === provider && identity.subject === subject,
    );
    return Promise.resolve(found?.userId ?? null);
  }

  existsForUser(_tx: unknown, userId: string, provider: OAuthProviderName): Promise<boolean> {
    return Promise.resolve(
      this.identities.some(
        (identity) => identity.userId === userId && identity.provider === provider,
      ),
    );
  }

  link(_tx: unknown, identity: NewOAuthIdentity): Promise<void> {
    this.identities.push({ ...identity });
    return Promise.resolve();
  }

  deleteForUser(_tx: unknown, userId: string): Promise<void> {
    for (let index = this.identities.length - 1; index >= 0; index -= 1) {
      if (this.identities[index]?.userId === userId) this.identities.splice(index, 1);
    }
    return Promise.resolve();
  }
}
