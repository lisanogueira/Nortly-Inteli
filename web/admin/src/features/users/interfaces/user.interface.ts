export type UserStatus = 'open' | 'suspended' | 'banned' | 'closed';
export type UserPlan = 'free' | 'paid';
export type UserAction = 'suspend' | 'reactivate' | 'ban' | 'delete';

export interface AdminUserItem {
  id: string;
  name: string;
  email: string;
  plan: UserPlan;
  status: UserStatus;
  createdAt: string;
  version: number;
}

export interface UserListPage {
  items: AdminUserItem[];
  nextCursor: string | null;
}

export interface UserListFilters {
  q: string;
  status: UserStatus | null;
}

export interface UserSanction {
  id: string;
  kind: 'suspension' | 'ban';
  reason: string;
  startsAt: string;
  endsAt: string | null;
  liftedAt: string | null;
  active: boolean;
}

export interface UserCaseRef {
  id: string;
  targetType: string;
  resolution: string | null;
  openedAt: string;
}

export interface AdminUserDetail extends AdminUserItem {
  career: { id: string; name: string } | null;
  onboardingCompleted: boolean;
  sanctions: UserSanction[];
  cases: UserCaseRef[];
  purgeAt: string | null;
  availableActions: UserAction[];
}

export type UserActionBody =
  | { action: 'suspend'; days: number; reason: string; version: number }
  | { action: 'reactivate'; reason: string; version: number }
  | { action: 'ban'; reason: string; confirmation: 'BANIR'; version: number }
  | { action: 'delete'; reason: string; confirmation: 'EXCLUIR'; version: number };
