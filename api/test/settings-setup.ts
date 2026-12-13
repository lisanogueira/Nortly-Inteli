import { FeatureFlags } from '../src/settings/feature-flags';
import { GlobalNotices } from '../src/settings/global-notices';
import { FakeClock } from './fakes/clock';
import { FakeFeatureFlagRepository } from './fakes/feature-flag-repository';
import { FakeGlobalNoticeRepository } from './fakes/global-notice-repository';

export function settingsKit() {
  const flagRepository = new FakeFeatureFlagRepository();
  const noticeRepository = new FakeGlobalNoticeRepository();
  const clock = new FakeClock(new Date('2026-10-24T15:00:00Z'));
  flagRepository.seed(clock.now());
  return {
    flagRepository,
    noticeRepository,
    flags: new FeatureFlags(flagRepository),
    notices: new GlobalNotices(noticeRepository),
  };
}
