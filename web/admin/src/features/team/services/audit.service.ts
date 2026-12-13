import { adminHttp } from '@admin/shared/lib/http';
import type { AuditFilters } from '../interfaces/audit.interface';
import { auditPageSchema } from '../schemas/audit.schema';

function startOfDay(date: string): string {
  return new Date(`${date}T00:00:00-03:00`).toISOString();
}

function endOfDay(date: string): string {
  return new Date(`${date}T23:59:59.999-03:00`).toISOString();
}

export const auditService = {
  list: async (filters: AuditFilters, cursor: string | null) => {
    const action = filters.action.trim();
    const result = await adminHttp.get<unknown>('/audit', {
      params: {
        limit: 20,
        ...(action ? { action } : {}),
        ...(filters.targetType ? { targetType: filters.targetType } : {}),
        ...(filters.from ? { from: startOfDay(filters.from) } : {}),
        ...(filters.to ? { to: endOfDay(filters.to) } : {}),
        ...(cursor ? { cursor } : {}),
      },
    });
    return auditPageSchema.parse(result.data);
  },
};
