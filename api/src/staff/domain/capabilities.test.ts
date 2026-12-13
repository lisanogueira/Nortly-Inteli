import { staffCapabilities } from '../../common/staff-principal';
import { capabilitiesFor, hasCapability } from './capabilities';

it('grants every capability to a founder', () => {
  expect(capabilitiesFor('founder')).toEqual([...staffCapabilities]);
  for (const capability of staffCapabilities) {
    expect(hasCapability('founder', capability)).toBe(true);
  }
});

it('limits a reviewer to queues, decisions and cases', () => {
  expect(capabilitiesFor('reviewer')).toEqual([
    'overview.read',
    'mentorship.decide',
    'trail-proposal.decide',
    'case.decide',
    'case.suspend',
  ]);
});

it.each([
  'catalog.edit',
  'account.manage',
  'account.destroy',
  'settings.manage',
  'team.manage',
  'audit.read',
] as const)('denies %s to a reviewer', (capability) => {
  expect(hasCapability('reviewer', capability)).toBe(false);
});
