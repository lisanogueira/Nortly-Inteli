const integer = new Intl.NumberFormat('pt-BR');
const nonBreakingSpace = new RegExp(String.fromCharCode(160), 'g');
const currency = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL' });

export function formatNumber(value: number): string {
  return integer.format(value);
}

export function formatXp(value: number): string {
  return `${integer.format(value)} XP`;
}

export function formatCurrency(cents: number): string {
  return currency.format(cents / 100).replace(nonBreakingSpace, ' ');
}

export function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, Math.round(totalSeconds));
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export function formatRelativeTime(isoDate: string, now: Date = new Date()): string {
  const diffMinutes = Math.round((now.getTime() - new Date(isoDate).getTime()) / 60_000);
  if (diffMinutes < 1) return 'agora';
  if (diffMinutes < 60) return `há ${diffMinutes} min`;
  const diffHours = Math.round(diffMinutes / 60);
  if (diffHours < 24) return `há ${diffHours} h`;
  const diffDays = Math.round(diffHours / 24);
  return diffDays === 1 ? 'ontem' : `há ${diffDays} dias`;
}

const dateOnly = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});
const dateAndTime = new Intl.DateTimeFormat('pt-BR', {
  dateStyle: 'short',
  timeStyle: 'short',
  timeZone: 'America/Sao_Paulo',
});

export function formatDate(isoDate: string): string {
  return dateOnly.format(new Date(isoDate));
}

export function formatDateTime(isoDate: string): string {
  return dateAndTime.format(new Date(isoDate));
}
