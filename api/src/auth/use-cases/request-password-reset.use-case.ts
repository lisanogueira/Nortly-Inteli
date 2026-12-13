import { Inject, Injectable } from '@nestjs/common';
import { PinoLogger } from 'nestjs-pino';
import { CLOCK, type Clock } from '../../common/clock';
import { normalizeEmail } from '../../common/email';
import { hashToken, newId, newToken } from '../../common/ids';
import { ENV, type Env } from '../../config/env';
import { DatabaseService } from '../../database/database.service';
import { MAILER, type MailMessage, type Mailer } from '../../mail';
import {
  PASSWORD_RESET_TOKEN_REPOSITORY,
  type PasswordResetTokenRepository,
} from '../interfaces/password-reset-token.repository';
import { USER_REPOSITORY, type UserRepository } from '../interfaces/user.repository';

export interface RequestPasswordResetInput {
  email: string;
}

type ResetEnv = Pick<Env, 'APP_URL' | 'PASSWORD_RESET_TTL_MINUTES'>;

const millisecondsPerMinute = 60_000;

@Injectable()
export class RequestPasswordResetUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(PASSWORD_RESET_TOKEN_REPOSITORY)
    private readonly resetTokens: Pick<PasswordResetTokenRepository, 'create'>,
    @Inject(MAILER) private readonly mailer: Mailer,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(ENV) private readonly env: ResetEnv,
    @Inject(PinoLogger) private readonly logger: Pick<PinoLogger, 'warn'>,
  ) {}

  async execute(input: RequestPasswordResetInput): Promise<void> {
    const email = normalizeEmail(input.email);
    const message = await this.database.transaction(async (tx) => {
      const user = await this.users.findByEmail(tx, email);
      if (!user?.passwordHash) return null;
      const raw = newToken();
      await this.resetTokens.create(tx, {
        id: newId(),
        userId: user.id,
        tokenHash: hashToken(raw),
        expiresAt: new Date(
          this.clock.now().getTime() + this.env.PASSWORD_RESET_TTL_MINUTES * millisecondsPerMinute,
        ),
      });
      return this.buildMessage(user.email, raw);
    });
    if (message) await this.send(message);
  }

  private buildMessage(to: string, raw: string): MailMessage {
    return {
      to,
      subject: 'Redefinir sua senha no Nortly',
      text: `Use este link para redefinir sua senha: ${this.env.APP_URL}/redefinir-senha?token=${raw}`,
    };
  }

  private async send(message: MailMessage): Promise<void> {
    try {
      await this.mailer.send(message);
    } catch (error) {
      this.logger.warn({ event: 'password_reset_mail_failed', to: message.to, err: error });
    }
  }
}
