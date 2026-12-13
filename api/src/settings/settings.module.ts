import { Module } from '@nestjs/common';
import { CLOCK, systemClock } from '../common/clock';
import { ConfigController } from './controllers/config.controller';
import { FeatureFlags } from './feature-flags';
import { GlobalNotices } from './global-notices';
import { FEATURE_FLAG_REPOSITORY } from './interfaces/feature-flag.repository';
import { GLOBAL_NOTICE_REPOSITORY } from './interfaces/global-notice.repository';
import { PrismaFeatureFlagRepository } from './repositories/prisma-feature-flag.repository';
import { PrismaGlobalNoticeRepository } from './repositories/prisma-global-notice.repository';
import { GetPublicConfigUseCase } from './use-cases/get-public-config.use-case';

@Module({
  controllers: [ConfigController],
  providers: [
    { provide: FEATURE_FLAG_REPOSITORY, useClass: PrismaFeatureFlagRepository },
    { provide: GLOBAL_NOTICE_REPOSITORY, useClass: PrismaGlobalNoticeRepository },
    { provide: CLOCK, useValue: systemClock },
    FeatureFlags,
    GlobalNotices,
    GetPublicConfigUseCase,
  ],
  exports: [FeatureFlags, GlobalNotices],
})
export class SettingsModule {}
