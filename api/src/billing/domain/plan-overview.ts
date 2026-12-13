import { productRules } from '../../config/product-rules';

type Tool = 'resume' | 'interview';

export interface OverviewSnapshot {
  tier: 'free' | 'paid';
  limit: number;
  used: Record<Tool, number>;
  subscription: {
    method: 'card' | 'pix';
    cardLast4: string | null;
    renewsAt: Date;
    cancelAtPeriodEnd: boolean;
  } | null;
}

interface UsageItem {
  used: number;
  limit: number;
}

export interface PlanOverview {
  priceCents: number;
  refundDays: number;
  limits: { free: number; paid: number };
  subscription: {
    tier: 'free' | 'paid';
    status: 'none' | 'active' | 'canceling';
    renewsAt: string | null;
    method: 'card' | 'pix' | null;
    cardLast4: string | null;
  };
  usage: Record<Tool, UsageItem>;
}

function usageItem(snapshot: OverviewSnapshot, tool: Tool): UsageItem {
  return { used: Math.min(snapshot.used[tool], snapshot.limit), limit: snapshot.limit };
}

function subscriptionView(snapshot: OverviewSnapshot): PlanOverview['subscription'] {
  const { subscription } = snapshot;
  if (snapshot.tier !== 'paid' || !subscription) {
    return { tier: 'free', status: 'none', renewsAt: null, method: null, cardLast4: null };
  }
  return {
    tier: 'paid',
    status: subscription.cancelAtPeriodEnd ? 'canceling' : 'active',
    renewsAt: subscription.renewsAt.toISOString(),
    method: subscription.method,
    cardLast4: subscription.cardLast4,
  };
}

export function planOverview(snapshot: OverviewSnapshot, priceCents: number): PlanOverview {
  return {
    priceCents,
    refundDays: productRules.refundDays,
    limits: { free: productRules.aiFreeMonthlyLimit, paid: productRules.aiPaidMonthlyLimit },
    subscription: subscriptionView(snapshot),
    usage: { resume: usageItem(snapshot, 'resume'), interview: usageItem(snapshot, 'interview') },
  };
}
