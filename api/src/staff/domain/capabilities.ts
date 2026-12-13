import {
  staffCapabilities,
  type StaffCapability,
  type StaffRole,
} from '../../common/staff-principal';

const reviewerCapabilities: ReadonlySet<StaffCapability> = new Set<StaffCapability>([
  'overview.read',
  'mentorship.decide',
  'trail-proposal.decide',
  'case.decide',
  'case.suspend',
]);

const capabilityMatrix: Record<StaffRole, ReadonlySet<StaffCapability>> = {
  founder: new Set(staffCapabilities),
  reviewer: reviewerCapabilities,
};

export function hasCapability(role: StaffRole, capability: StaffCapability): boolean {
  return capabilityMatrix[role].has(capability);
}

export function capabilitiesFor(role: StaffRole): StaffCapability[] {
  return staffCapabilities.filter((capability) => hasCapability(role, capability));
}
