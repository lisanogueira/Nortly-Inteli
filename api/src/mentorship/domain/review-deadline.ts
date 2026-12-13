import { addDays, atDayTime, dayKey, timeKey } from '../../common/sao-paulo-time';
import { productRules } from '../../config/product-rules';

const saturday = 6;
const sunday = 0;
const millisecondsPerMinute = 60_000;

function isBusinessDay(day: string): boolean {
  const weekday = new Date(`${day}T00:00:00.000Z`).getUTCDay();
  return weekday !== saturday && weekday !== sunday;
}

export function reviewDeadline(
  submittedAt: Date,
  businessDays: number = productRules.mentorReviewBusinessDays,
): Date {
  let day = dayKey(submittedAt);
  let counted = 0;
  while (counted < businessDays) {
    day = addDays(day, 1);
    if (isBusinessDay(day)) counted += 1;
  }
  const withinMinute = submittedAt.getTime() % millisecondsPerMinute;
  return new Date(atDayTime(day, timeKey(submittedAt)).getTime() + withinMinute);
}
