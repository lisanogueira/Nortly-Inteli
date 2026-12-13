import { Inject, Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import { DatabaseService } from '../../database/database.service';
import {
  REFRESH_TOKEN_REPOSITORY,
  type RefreshTokenRepository,
} from '../interfaces/refresh-token.repository';

@Injectable()
export class PurgeRefreshTokensUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(REFRESH_TOKEN_REPOSITORY) private readonly refreshTokens: RefreshTokenRepository,
  ) {}

  async execute(at: Date): Promise<number> {
    const batch = productRules.refreshTokenPurgeBatch;
    let total = 0;
    let deleted: number;
    do {
      deleted = await this.database.transaction((tx) =>
        this.refreshTokens.deleteExpired(tx, at, batch),
      );
      total += deleted;
    } while (deleted === batch);
    return total;
  }
}
