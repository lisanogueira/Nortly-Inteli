import { http } from '@/shared/lib/http';
import type { Attempt, AttemptSummary, BlockAnswerInput } from '../interfaces/simulado.interface';
import { attemptListSchema, attemptSchema } from '../schemas/simulado.schema';

export const simuladoService = {
  async list(): Promise<AttemptSummary[]> {
    const { data } = await http.get<unknown>('/simulado/attempts');
    return attemptListSchema.parse(data).attempts;
  },
  async start(): Promise<Attempt> {
    const { data } = await http.post<unknown>('/simulado/attempts');
    return attemptSchema.parse(data);
  },
  async get(id: string): Promise<Attempt> {
    const { data } = await http.get<unknown>(`/simulado/attempts/${id}`);
    return attemptSchema.parse(data);
  },
  async submit(
    id: string,
    block: number,
    answers: BlockAnswerInput[],
    discardedId: string | null,
  ): Promise<Attempt> {
    const { data } = await http.post<unknown>(`/simulado/attempts/${id}/blocks/${String(block)}`, {
      answers,
      discardedId,
    });
    return attemptSchema.parse(data);
  },
};
