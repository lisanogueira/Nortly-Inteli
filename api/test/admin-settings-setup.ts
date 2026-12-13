import { Partners } from '../src/content/partners';
import { auditKit } from './audit-setup';
import { FakePartnerRepository } from './fakes/partner-repository';
import { settingsKit } from './settings-setup';

export const founderActor = {
  id: 'staff-founder',
  role: 'founder' as const,
  requestId: 'req-settings',
};

export function adminSettingsKit() {
  const audit = auditKit();
  const settings = settingsKit();
  const partnerRepository = new FakePartnerRepository();
  return {
    ...audit,
    ...settings,
    partnerRepository,
    partners: new Partners(partnerRepository),
  };
}
