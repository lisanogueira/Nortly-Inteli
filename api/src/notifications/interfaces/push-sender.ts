import type { NotificationKind } from './notification.repository';

export interface PushMessage {
  userId: string;
  kind: NotificationKind;
  title: string;
  body: string;
}

export interface PushSender {
  send(message: PushMessage): Promise<void>;
}

export const PUSH_SENDER = Symbol('PUSH_SENDER');
