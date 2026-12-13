import { http } from '@/shared/lib/http';
import type { StageDetails } from '../interfaces/stage.interface';
import type { Trail, TrailCareer, TrailCompletion } from '../interfaces/trail.interface';
import { okSchema, stageDetailsSchema } from '../schemas/stage.schema';
import { trailCareersSchema, trailCompletionSchema, trailSchema } from '../schemas/trail.schema';

export const trailService = {
  async get(): Promise<Trail> {
    const { data } = await http.get<unknown>('/trail');
    return trailSchema.parse(data);
  },
  async careers(): Promise<TrailCareer[]> {
    const { data } = await http.get<unknown>('/trail/careers');
    return trailCareersSchema.parse(data).careers;
  },
  async switchTo(careerId: string): Promise<Trail> {
    const { data } = await http.post<unknown>('/trail/switch', { careerId });
    return trailSchema.parse(data);
  },
  async completion(): Promise<TrailCompletion> {
    const { data } = await http.get<unknown>('/trail/completion');
    return trailCompletionSchema.parse(data);
  },
  async stage(stageId: string): Promise<StageDetails> {
    const { data } = await http.get<unknown>(`/stages/${stageId}`);
    return stageDetailsSchema.parse(data);
  },
  async setHelped(stageId: string, helped: boolean): Promise<void> {
    const { data } = await http.post<unknown>(`/stages/${stageId}/recommendation/helped`, {
      helped,
    });
    okSchema.parse(data);
  },
  async report(stageId: string): Promise<void> {
    const { data } = await http.post<unknown>(`/stages/${stageId}/recommendation/report`);
    okSchema.parse(data);
  },
};
