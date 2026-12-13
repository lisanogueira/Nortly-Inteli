import { Injectable } from '@nestjs/common';
import { productRules } from '../../config/product-rules';
import type { Tx } from '../../database/tx';
import type {
  ReminderAudienceRepository,
  ReminderWindow,
} from '../interfaces/reminder-audience.repository';

interface IdRow {
  id: string;
}

@Injectable()
export class PrismaReminderAudienceRepository implements ReminderAudienceRepository {
  async dailyReminderDue(tx: Tx, window: ReminderWindow): Promise<string[]> {
    const rows = await tx.$queryRaw<IdRow[]>`
      select u.id
      from users u
      join trail_enrollments e on e.user_id = u.id
      left join notification_preferences p on p.user_id = u.id
      left join onboarding_profiles o on o.user_id = u.id
      where u.closed_at is null
        and u.onboarding_completed_at is not null
        and coalesce(p.reminder_time, o.reminder_time, ${productRules.defaultReminderTime})
          between ${window.from} and ${window.to}
        and not exists (
          select 1 from study_activities s
          where s.user_id = u.id and s.day = ${window.day}::date
        )
      order by u.id`;
    return rows.map((row) => row.id);
  }

  async streakAtRisk(tx: Tx, today: string, yesterday: string): Promise<string[]> {
    const rows = await tx.$queryRaw<IdRow[]>`
      select u.id
      from users u
      where u.closed_at is null
        and exists (
          select 1 from study_activities s
          where s.user_id = u.id and s.day = ${yesterday}::date
        )
        and not exists (
          select 1 from study_activities s
          where s.user_id = u.id and s.day = ${today}::date
        )
      order by u.id`;
    return rows.map((row) => row.id);
  }
}
