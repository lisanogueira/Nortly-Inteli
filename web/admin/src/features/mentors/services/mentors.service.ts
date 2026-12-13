import { adminHttp } from '@admin/shared/lib/http';
import { mentorDetailSchema, mentorListPageSchema } from '../schemas/mentor.schema';
import type { MentorDecisionBody, MentorListFilters } from '../interfaces/mentor.interface';

export const mentorsService = {
  list: async (filters: MentorListFilters, cursor: string | null) => {
    const q = filters.q.trim();
    const result = await adminHttp.get<unknown>('/mentorships', {
      params: {
        status: filters.status,
        limit: 20,
        ...(q ? { q } : {}),
        ...(cursor ? { cursor } : {}),
      },
    });
    return mentorListPageSchema.parse(result.data);
  },
  detail: async (userId: string) => {
    const result = await adminHttp.get<unknown>(`/mentorships/${userId}`);
    return mentorDetailSchema.parse(result.data);
  },
  decide: async (userId: string, body: MentorDecisionBody) => {
    const result = await adminHttp.post<unknown>(`/mentorships/${userId}/decision`, body);
    return mentorDetailSchema.parse(result.data);
  },
  undo: async (userId: string, decisionId: string, version: number) => {
    const result = await adminHttp.post<unknown>(`/mentorships/${userId}/decision/undo`, {
      decisionId,
      version,
    });
    return mentorDetailSchema.parse(result.data);
  },
};
