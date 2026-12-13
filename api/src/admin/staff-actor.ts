import type { StaffRole } from '../common/staff-principal';

export interface StaffActor {
  id: string;
  role: StaffRole;
  requestId: string | null;
}
