import { AccountClosure } from '../src/account/account-closure';
import { AccountOverview } from '../src/account/account-overview';
import type {
  SavedResultKind,
  SavedResultsReader,
} from '../src/account/interfaces/saved-results-reader';
import { ClearSavedResultsUseCase } from '../src/account/use-cases/clear-saved-results.use-case';
import { DeleteAccountUseCase } from '../src/account/use-cases/delete-account.use-case';
import { GetAccountUseCase } from '../src/account/use-cases/get-account.use-case';
import { PurgeClosedAccountsUseCase } from '../src/account/use-cases/purge-closed-accounts.use-case';
import { SendPasswordResetUseCase } from '../src/account/use-cases/send-password-reset.use-case';
import { UnblockPersonUseCase } from '../src/account/use-cases/unblock-person.use-case';
import { AccountCloser } from '../src/auth/account-closer';
import type { UserRecord } from '../src/auth/interfaces/user.repository';
import { Subscriptions } from '../src/billing/subscriptions';
import { CommunityEraser } from '../src/community/community-eraser';
import { RoomEraser } from '../src/rooms/room-eraser';
import { RecordingAccessCache, committingDatabase } from './fakes/access-cache';
import { FakeOAuthIdentityRepository } from './fakes/oauth-identity-repository';
import { FakeRefreshTokenRepository } from './fakes/refresh-token-repository';
import { FakeSubscriptionRepository } from './fakes/subscription-repository';
import { FakeUserRepository } from './fakes/user-repository';
import { moderationKit } from './moderation-setup';
import { roomsKit } from './rooms-setup';

export class FakeSavedResults implements SavedResultsReader {
  readonly stored = { resume: 0, interview: 0 };

  counts(): Promise<{ resume: number; interview: number }> {
    return Promise.resolve({ ...this.stored });
  }

  clear(_tx: unknown, _userId: string, kind: SavedResultKind): Promise<void> {
    this.stored[kind] = 0;
    return Promise.resolve();
  }
}

export class RecordingPasswordReset {
  readonly requested: string[] = [];

  execute(input: { email: string }): Promise<void> {
    this.requested.push(input.email);
    return Promise.resolve();
  }
}

function user(id: string, name: string, overrides: Partial<UserRecord> = {}): UserRecord {
  return {
    id,
    name,
    email: `${id}@nortly.dev`,
    phone: '+5511912345678',
    passwordHash: 'hashed:x',
    provider: 'email',
    role: 'user',
    onboardingCompletedAt: null,
    ...overrides,
  };
}

export function accountKit() {
  const social = roomsKit();
  const cases = moderationKit();
  const users = new FakeUserRepository([
    user('ana', 'Ana'),
    user('bia', 'Bia', { phone: null, passwordHash: null, provider: 'google' }),
  ]);
  const identities = new FakeOAuthIdentityRepository();
  const tokens = new FakeRefreshTokenRepository();
  const savedResults = new FakeSavedResults();
  const subscriptionRows = new FakeSubscriptionRepository();
  const reset = new RecordingPasswordReset();
  const { database, clock, moderation, notifier, publicProfiles } = social;
  const overview = new AccountOverview(users, moderation, publicProfiles, savedResults);
  const closer = new AccountCloser(users, identities, tokens);
  const communityEraser = new CommunityEraser(
    social.posts,
    social.replies,
    social.reports,
    social.blocks,
  );
  const roomEraser = new RoomEraser(social.rooms, social.presences, social.reminders);
  const accessEvents: string[] = [];
  const accessCache = new RecordingAccessCache(accessEvents);
  const closure = new AccountClosure(
    closer,
    communityEraser,
    roomEraser,
    new Subscriptions(subscriptionRows),
    notifier,
    social.avatars,
    cases.moderation,
  );
  return {
    ...social,
    cases,
    users,
    identities,
    tokens,
    savedResults,
    subscriptionRows,
    reset,
    getAccount: new GetAccountUseCase(database, overview),
    unblockPerson: new UnblockPersonUseCase(database, moderation, overview),
    clearSavedResults: new ClearSavedResultsUseCase(database, savedResults, overview),
    sendPasswordReset: new SendPasswordResetUseCase(database, users, reset),
    closure,
    accessEvents,
    deleteAccount: new DeleteAccountUseCase(
      committingDatabase(database, accessEvents),
      clock,
      closure,
      accessCache,
    ),
    purge: new PurgeClosedAccountsUseCase(database, users),
  };
}
