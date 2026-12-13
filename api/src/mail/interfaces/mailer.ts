export interface MailMessage {
  to: string;
  subject: string;
  text: string;
}

export interface Mailer {
  readonly delivers: boolean;
  send(message: MailMessage): Promise<void>;
}

export const MAILER = Symbol('MAILER');
