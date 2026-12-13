import { Inject, Injectable } from '@nestjs/common';
import { AccessCache } from '../../auth';
import { UnprocessableError } from '../../common/app-error';
import { CLOCK, type Clock } from '../../common/clock';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import { AccountClosure } from '../account-closure';
import type { DeleteAccountResult } from '../dtos/account.dto';

const confirmationWord = 'EXCLUIR';

@Injectable()
export class DeleteAccountUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(CLOCK) private readonly clock: Clock,
    @Inject(AccountClosure) private readonly closure: AccountClosure,
    @Inject(AccessCache) private readonly accessCache: Pick<AccessCache, 'invalidate'>,
  ) {}

  async execute(userId: string, confirmation: string): Promise<DeleteAccountResult> {
    if (confirmation.trim() !== confirmationWord) {
      throw new UnprocessableError('confirmation_required', `Type ${confirmationWord} to confirm`);
    }
    const closed = await this.database.transaction((tx) =>
      this.closure.close(tx, userId, this.clock.now()),
    );
    this.accessCache.invalidate(userId);
    await this.closure.release(closed);
    return { ok: true, purgeWithinDays: productRules.accountPurgeDays };
  }
}
