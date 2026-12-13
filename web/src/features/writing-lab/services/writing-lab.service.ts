import { http } from '@/shared/lib/http';
import type { Essay, EssayPrompt, EssaySummary } from '../interfaces/writing-lab.interface';
import {
  essayListSchema,
  essayPromptSchema,
  essaySchema,
  promptsResponseSchema,
} from '../schemas/writing-lab.schema';

export const writingLabService = {
  async prompts(): Promise<EssayPrompt[]> {
    const { data } = await http.get<unknown>('/writing-lab/prompts');
    return promptsResponseSchema.parse(data).prompts;
  },
  async generatePrompt(): Promise<EssayPrompt> {
    const { data } = await http.post<unknown>('/writing-lab/prompts/generate');
    return essayPromptSchema.parse(data);
  },
  async essays(): Promise<EssaySummary[]> {
    const { data } = await http.get<unknown>('/writing-lab/essays');
    return essayListSchema.parse(data).essays;
  },
  async essay(id: string): Promise<Essay> {
    const { data } = await http.get<unknown>(`/writing-lab/essays/${id}`);
    return essaySchema.parse(data);
  },
  async create(promptId: string): Promise<Essay> {
    const { data } = await http.post<unknown>('/writing-lab/essays', { promptId });
    return essaySchema.parse(data);
  },
  async saveVersion(id: string, text: string): Promise<Essay> {
    const { data } = await http.post<unknown>(`/writing-lab/essays/${id}/versions`, { text });
    return essaySchema.parse(data);
  },
  async review(id: string, number: number): Promise<Essay> {
    const { data } = await http.post<unknown>(
      `/writing-lab/essays/${id}/versions/${String(number)}/review`,
    );
    return essaySchema.parse(data);
  },
};
