import { Inject, Injectable } from '@nestjs/common';
import { AccountCloser } from '../auth';
import { Subscriptions } from '../billing';
import { CommunityEraser } from '../community';
import type { Tx } from '../database/tx';
import { ModerationCases } from '../moderation';
import { Notifier } from '../notifications';
import { Avatars } from '../profile';
import { RoomEraser } from '../rooms';

export interface ClosedAccount {
  avatarKey: string | null;
}

@Injectable()
export class AccountClosure {
  constructor(
    @Inject(AccountCloser) private readonly closer: Pick<AccountCloser, 'close'>,
    @Inject(CommunityEraser) private readonly community: Pick<CommunityEraser, 'eraseMember'>,
    @Inject(RoomEraser) private readonly rooms: Pick<RoomEraser, 'eraseMember'>,
    @Inject(Subscriptions) private readonly subscriptions: Pick<Subscriptions, 'endActive'>,
    @Inject(Notifier) private readonly notifier: Pick<Notifier, 'forgetActor'>,
    @Inject(Avatars) private readonly avatars: Pick<Avatars, 'detach' | 'discard'>,
    @Inject(ModerationCases) private readonly moderation: Pick<ModerationCases, 'forgetAuthor'>,
  ) {}

  async close(tx: Tx, userId: string, at: Date): Promise<ClosedAccount> {
    await this.closer.close(tx, userId, at);
    await this.community.eraseMember(tx, userId, at);
    await this.rooms.eraseMember(tx, userId, at);
    await this.subscriptions.endActive(tx, userId, at);
    await this.notifier.forgetActor(tx, userId);
    await this.moderation.forgetAuthor(tx, userId);
    return { avatarKey: await this.avatars.detach(tx, userId) };
  }

  release(closed: ClosedAccount): Promise<void> {
    return this.avatars.discard(closed.avatarKey);
  }
}
