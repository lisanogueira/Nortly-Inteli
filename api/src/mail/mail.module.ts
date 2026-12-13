import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { MAIL_OUTBOX_REPOSITORY } from './interfaces/mail-outbox.repository';
import { MAILER } from './interfaces/mailer';
import { MailOutbox } from './mail-outbox';
import { PrismaMailOutboxRepository } from './repositories/prisma-mail-outbox.repository';
import { LogMailer } from './services/log-mailer';
import { DeliverMailOutboxUseCase } from './use-cases/deliver-mail-outbox.use-case';

@Module({
  providers: [
    { provide: MAILER, useClass: LogMailer },
    { provide: MAIL_OUTBOX_REPOSITORY, useClass: PrismaMailOutboxRepository },
    { provide: CLOCK, useValue: systemClock },
    MailOutbox,
    DeliverMailOutboxUseCase,
  ],
  exports: [MAILER, MailOutbox, DeliverMailOutboxUseCase],
})
export class MailModule {}
