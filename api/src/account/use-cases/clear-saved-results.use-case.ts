import { Inject, Injectable } from '@nestjs/common';
import { NotFoundError } from '../../common/app-error';
import { DatabaseService } from '../../database/database.service';
import { AccountOverview } from '../account-overview';
import type { AccountInfo } from '../dtos/account.dto';
import {
  SAVED_RESULTS_READER,
  type SavedResultKind,
  type SavedResultsReader,
} from '../interfaces/saved-results-reader';

const kinds: readonly SavedResultKind[] = ['resume', 'interview'];

@Injectable()
export class ClearSavedResultsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(SAVED_RESULTS_READER) private readonly savedResults: SavedResultsReader,
    @Inject(AccountOverview) private readonly overview: AccountOverview,
  ) {}

  async execute(userId: string, kind: string): Promise<AccountInfo> {
    const found = kinds.find((candidate) => candidate === kind);
    if (!found) throw new NotFoundError('Unknown saved result kind');
    return this.database.transaction(async (tx) => {
      await this.savedResults.clear(tx, userId, found);
      return this.overview.of(tx, userId);
    });
  }
}
