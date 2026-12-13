import { Inject, Injectable } from '@nestjs/common';
import { Partners } from '../../content';
import { DatabaseService } from '../../database/database.service';
import { featureFlagDescriptions, FeatureFlags, GlobalNotices } from '../../settings';
import { flagView, noticeView, partnerView } from '../domain/settings-views';
import type { Settings } from '../dtos/admin-settings.dto';

@Injectable()
export class GetSettingsUseCase {
  constructor(
    @Inject(DatabaseService) private readonly database: Pick<DatabaseService, 'transaction'>,
    @Inject(FeatureFlags) private readonly flags: Pick<FeatureFlags, 'list'>,
    @Inject(Partners) private readonly partners: Pick<Partners, 'list'>,
    @Inject(GlobalNotices) private readonly notices: Pick<GlobalNotices, 'list'>,
  ) {}

  execute(): Promise<Settings> {
    return this.database.transaction(async (tx) => {
      const flags = await this.flags.list(tx);
      const partners = await this.partners.list(tx);
      const notices = await this.notices.list(tx);
      return {
        flags: flags.map((flag) => flagView(flag, featureFlagDescriptions)),
        partners: partners.map(partnerView),
        notices: notices.map(noticeView),
      };
    });
  }
}
