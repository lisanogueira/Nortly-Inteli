export type UserStatusView = 'open' | 'suspended' | 'banned' | 'closed';
export type PlanView = 'free' | 'paid';

export interface UserFacts {
  id: string;
  name: string;
  email: string;
  status: UserStatusView;
  createdAt: Date;
  adminVersion: number;
}

export interface UserItemView {
  id: string;
  name: string;
  email: string;
  plan: PlanView;
  status: UserStatusView;
  createdAt: string;
  version: number;
}

export function userItemView(facts: UserFacts, plan: PlanView): UserItemView {
  return {
    id: facts.id,
    name: facts.name,
    email: facts.email,
    plan,
    status: facts.status,
    createdAt: facts.createdAt.toISOString(),
    version: facts.adminVersion,
  };
}

export interface UserDetailFacts extends UserFacts {
  career: { id: string; name: string } | null;
  onboardingCompleted: boolean;
  closedAt: Date | null;
  sanctions: {
    id: string;
    kind: 'suspension' | 'ban';
    reason: string;
    startsAt: Date;
    endsAt: Date | null;
    liftedAt: Date | null;
  }[];
  cases: {
    id: string;
    targetType: string;
    resolution: string | null;
    openedAt: Date;
  }[];
}

export interface UserDetailView extends UserItemView {
  career: { id: string; name: string } | null;
  onboardingCompleted: boolean;
  sanctions: {
    id: string;
    kind: 'suspension' | 'ban';
    reason: string;
    startsAt: string;
    endsAt: string | null;
    liftedAt: string | null;
  }[];
  cases: { id: string; targetType: string; resolution: string | null; openedAt: string }[];
  purgeAt: string | null;
}

const millisecondsPerDay = 86_400_000;

export function userDetailView(
  facts: UserDetailFacts,
  plan: PlanView,
  purgeDays: number,
): UserDetailView {
  return {
    ...userItemView(facts, plan),
    career: facts.career,
    onboardingCompleted: facts.onboardingCompleted,
    sanctions: facts.sanctions.map((sanction) => ({
      id: sanction.id,
      kind: sanction.kind,
      reason: sanction.reason,
      startsAt: sanction.startsAt.toISOString(),
      endsAt: sanction.endsAt?.toISOString() ?? null,
      liftedAt: sanction.liftedAt?.toISOString() ?? null,
    })),
    cases: facts.cases.map((entry) => ({
      id: entry.id,
      targetType: entry.targetType,
      resolution: entry.resolution,
      openedAt: entry.openedAt.toISOString(),
    })),
    purgeAt: facts.closedAt
      ? new Date(facts.closedAt.getTime() + purgeDays * millisecondsPerDay).toISOString()
      : null,
  };
}
