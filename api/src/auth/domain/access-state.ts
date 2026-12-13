export type AccessState =
  | { status: 'open' }
  | { status: 'closed' }
  | { status: 'banned' }
  | { status: 'suspended'; until: Date };

export interface AccessSnapshot {
  state: AccessState;
  passwordChangedAt: Date | null;
}

export interface SanctionWindow {
  kind: 'suspension' | 'ban';
  startsAt: Date;
  endsAt: Date | null;
  liftedAt: Date | null;
}

export function isSanctionActive(sanction: SanctionWindow, at: Date): boolean {
  if (sanction.liftedAt !== null) return false;
  if (sanction.kind === 'ban') return true;
  return (
    sanction.startsAt.getTime() <= at.getTime() &&
    sanction.endsAt !== null &&
    at.getTime() < sanction.endsAt.getTime()
  );
}

export function accessStateOf(
  closedAt: Date | null,
  sanctions: readonly SanctionWindow[],
  at: Date,
): AccessState {
  if (closedAt !== null) return { status: 'closed' };
  const active = sanctions.filter((sanction) => isSanctionActive(sanction, at));
  if (active.some((sanction) => sanction.kind === 'ban')) return { status: 'banned' };
  const ends = active.flatMap((sanction) => (sanction.endsAt ? [sanction.endsAt] : []));
  if (ends.length === 0) return { status: 'open' };
  return { status: 'suspended', until: new Date(Math.max(...ends.map((end) => end.getTime()))) };
}

export function issuedBeforePasswordChange(
  issuedAtSeconds: number,
  passwordChangedAt: Date | null,
): boolean {
  if (passwordChangedAt === null) return false;
  return issuedAtSeconds < Math.floor(passwordChangedAt.getTime() / 1000);
}
