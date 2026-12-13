import { SetMetadata, type CustomDecorator } from '@nestjs/common';
import type { StaffCapability } from './staff-principal';

export const STAFF_KEY = 'staff';

export type StaffStageRequirement = 'active' | 'mfa_pending' | 'any';

export interface StaffRouteOptions {
  recentMfa?: boolean;
  stage?: StaffStageRequirement;
}

export interface StaffRequirement {
  capability: StaffCapability | null;
  recentMfa: boolean;
  stage: StaffStageRequirement;
}

export function staffRequirement(
  capability: StaffCapability | null,
  options: StaffRouteOptions = {},
): StaffRequirement {
  return {
    capability,
    recentMfa: options.recentMfa ?? false,
    stage: options.stage ?? 'active',
  };
}

export function Staff(
  capability: StaffCapability | null,
  options: StaffRouteOptions = {},
): CustomDecorator {
  return SetMetadata(STAFF_KEY, staffRequirement(capability, options));
}
