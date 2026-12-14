import { http } from '@/shared/lib/http';
import type { Catalog, Session, SessionInput } from '../interfaces/project-lab.interface';
import { catalogSchema, sessionListSchema, sessionSchema } from '../schemas/project-lab.schema';

export const projectLabService = {
  async catalog(): Promise<Catalog> {
    const { data } = await http.get<unknown>('/project-lab/challenges');
    return catalogSchema.parse(data);
  },
  async sessions(): Promise<Session[]> {
    const { data } = await http.get<unknown>('/project-lab/sessions');
    return sessionListSchema.parse(data).sessions;
  },
  async save(input: SessionInput): Promise<Session> {
    const { data } = await http.post<unknown>('/project-lab/sessions', input);
    return sessionSchema.parse(data);
  },
};
