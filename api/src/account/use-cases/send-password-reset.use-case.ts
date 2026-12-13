import { Inject, Injectable } from '@nestjs/common';
import { RequestPasswordResetUseCase, USER_REPOSITORY, type UserRepository } from '../../auth';
import { ConflictError, UnauthorizedError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import type { Ok } from '../dtos/account.dto';

@Injectable()
export class SendPasswordResetUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(USER_REPOSITORY) private readonly users: UserRepository,
    @Inject(RequestPasswordResetUseCase)
    private readonly requestReset: Pick<RequestPasswordResetUseCase, 'execute'>,
  ) {}

  async execute(userId: string): Promise<Ok> {
    const user = await this.database.transaction((tx) => this.users.findById(tx, userId));
    if (!user) throw new UnauthorizedError('unauthenticated', 'Authentication required');
    if (!user.passwordHash) throw new ConflictError('no_password', 'The account has no password');
    await this.requestReset.execute({ email: user.email });
    return { ok: true };
  }
}
