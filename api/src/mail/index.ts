export { MailModule } from './mail.module';
export { MAILER } from './interfaces/mailer';
export type { MailMessage, Mailer } from './interfaces/mailer';
export type { OutboxMessage, OutboxStatus } from './interfaces/mail-outbox.repository';
export { MailOutbox } from './mail-outbox';
export {
  DeliverMailOutboxUseCase,
  mailOutboxMaxAttempts,
} from './use-cases/deliver-mail-outbox.use-case';
export type { MailDeliveryResult } from './use-cases/deliver-mail-outbox.use-case';
