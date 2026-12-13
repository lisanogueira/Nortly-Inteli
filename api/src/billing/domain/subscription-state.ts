export interface SubscriptionState {
  endedAt: Date | null;
  cancelAtPeriodEnd: boolean;
  renewsAt: Date;
}

export function isPaid(subscription: SubscriptionState | null, at: Date): boolean {
  if (!subscription || subscription.endedAt) return false;
  return !(subscription.cancelAtPeriodEnd && subscription.renewsAt.getTime() <= at.getTime());
}
