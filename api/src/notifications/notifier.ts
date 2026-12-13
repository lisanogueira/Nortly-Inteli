import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { newId } from '../common/ids';
import { addDays, dayKey, startOfDay } from '../common/sao-paulo-time';
import { productRules } from '../config/product-rules';
import type { Tx } from '../database/tx';
import { pushAllowed } from './domain/push-quota';
import {
  NOTIFICATION_PREFERENCES_REPOSITORY,
  type NotificationPreferencesRepository,
  type PreferenceKey,
} from './interfaces/notification-preferences.repository';
import {
  NOTIFICATION_REPOSITORY,
  type NotificationKind,
  type NotificationRepository,
} from './interfaces/notification.repository';
import { PUSH_SENDER, type PushMessage, type PushSender } from './interfaces/push-sender';

export interface NotificationInput {
  userId: string;
  kind: NotificationKind;
  preference: PreferenceKey | null;
  title: string;
  body: string;
  dedupeKey: string;
  actorId: string | null;
  at: Date;
}

@Injectable()
export class Notifier {
  constructor(
    @Inject(NOTIFICATION_REPOSITORY) private readonly notifications: NotificationRepository,
    @Inject(NOTIFICATION_PREFERENCES_REPOSITORY)
    private readonly preferences: NotificationPreferencesRepository,
    @Inject(PUSH_SENDER) private readonly sender: PushSender,
    @Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'warn'>,
  ) {}

  async notify(tx: Tx, input: NotificationInput): Promise<PushMessage | null> {
    if (input.preference) {
      const stored = await this.preferences.find(tx, input.userId);
      if (!stored[input.preference]) return null;
    }
    const id = newId();
    const inserted = await this.notifications.insertIfAbsent(tx, {
      id,
      userId: input.userId,
      actorId: input.actorId,
      kind: input.kind,
      title: input.title,
      body: input.body,
      dedupeKey: input.dedupeKey,
      createdAt: input.at,
    });
    if (!inserted) return null;
    await this.notifications.lockPushQuota(tx, input.userId);
    const day = dayKey(input.at);
    const pushedToday = await this.notifications.countPushedBetween(
      tx,
      input.userId,
      startOfDay(day),
      startOfDay(addDays(day, 1)),
    );
    if (!pushAllowed(pushedToday, productRules.pushPerDay)) return null;
    await this.notifications.markPushed(tx, id, input.at);
    return { userId: input.userId, kind: input.kind, title: input.title, body: input.body };
  }

  async deliver(message: PushMessage | null): Promise<void> {
    if (!message) return;
    try {
      await this.sender.send(message);
    } catch {
      this.logger.warn({ event: 'push_failed', userId: message.userId, kind: message.kind });
    }
  }

  unreadCount(tx: Tx, userId: string): Promise<number> {
    return this.notifications.countUnread(tx, userId);
  }

  forgetActor(tx: Tx, actorId: string): Promise<void> {
    return this.notifications.deleteByActor(tx, actorId);
  }
}
