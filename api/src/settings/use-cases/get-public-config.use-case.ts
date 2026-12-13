import { Inject, Injectable } from '@nestjs/common';
import { DatabaseService } from '../../database/database.service';
import type { PublicConfig } from '../dtos/config.dto';
import { GlobalNotices } from '../global-notices';

@Injectable()
export class GetPublicConfigUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'findPublished'>,
  ) {}

  execute(): Promise<PublicConfig> {
    return this.database.transaction(async (tx) => {
      const notice = await this.notices.findPublished(tx);
      if (!notice?.publishedAt) return { notice: null };
      return {
        notice: {
          id: notice.id,
          title: notice.title,
          text: notice.text,
          publishedAt: notice.publishedAt.toISOString(),
        },
      };
    });
  }
}
