import { addMonths, dayKey, startOfMonth } from '../../common/sao-paulo-time';

export interface UsagePeriod {
  start: Date;
  end: Date;
}

function monthIndex(at: Date): number {
  const [year = 0, month = 1] = dayKey(at).split('-').map(Number);
  return year * 12 + month - 1;
}

export function anniversaryIndex(at: Date, paidSince: Date): number {
  let months = Math.max(0, monthIndex(at) - monthIndex(paidSince));
  while (months > 0 && addMonths(paidSince, months).getTime() > at.getTime()) months -= 1;
  return months;
}

export function usagePeriod(at: Date, paidSince: Date | null): UsagePeriod {
  if (!paidSince) {
    const start = startOfMonth(at);
    return { start, end: addMonths(start, 1) };
  }
  const months = anniversaryIndex(at, paidSince);
  return { start: addMonths(paidSince, months), end: addMonths(paidSince, months + 1) };
}
