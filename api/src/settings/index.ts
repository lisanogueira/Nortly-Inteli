export {
  featureFlagDescriptions,
  featureFlagKeys,
  type FeatureFlagDescription,
  type FeatureFlagKey,
} from './domain/feature-flag-catalog';
export { FeatureFlags } from './feature-flags';
export type { FlagChangeInput, FlagChangeOutcome } from './feature-flags';
export type { FeatureFlagRecord } from './interfaces/feature-flag.repository';
export { SettingsModule } from './settings.module';
export { GlobalNotices } from './global-notices';
export type {
  NoticeChangeOutcome,
  NoticeCreation,
  NoticeEdit,
  NoticePublication,
} from './global-notices';
export type { GlobalNoticeRecord, NoticeStatus } from './interfaces/global-notice.repository';
export { publicConfigSchema } from './dtos/config.dto';
export type { PublicConfig } from './dtos/config.dto';
