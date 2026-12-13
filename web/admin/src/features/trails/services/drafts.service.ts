import { adminHttp } from '@admin/shared/lib/http';
import { publishResultDtoSchema } from '../schemas/catalog.schema';
import { careerPreviewSchema, draftViewSchema } from '../schemas/draft.schema';
import type { CareerPreview, DraftDocument, DraftView } from '../interfaces/draft.interface';

export const draftsService = {
  get: async (draftId: string): Promise<DraftView> => {
    const result = await adminHttp.get<unknown>(`/catalog/drafts/${draftId}`);
    return draftViewSchema.parse(result.data);
  },
  save: async (draftId: string, content: DraftDocument, version: number): Promise<DraftView> => {
    const result = await adminHttp.put<unknown>(`/catalog/drafts/${draftId}`, { content, version });
    return draftViewSchema.parse(result.data);
  },
  discard: async (draftId: string, version: number): Promise<void> => {
    await adminHttp.delete(`/catalog/drafts/${draftId}`, { params: { version } });
  },
  preview: async (draftId: string): Promise<CareerPreview> => {
    const result = await adminHttp.get<unknown>(`/catalog/drafts/${draftId}/preview`);
    const dto = careerPreviewSchema.parse(result.data);
    return {
      summary: dto.summary ?? '',
      stages: dto.stages.map((stage, stageIndex) => ({
        number: stage.number ?? stageIndex + 1,
        title: stage.title,
        description: stage.description ?? '',
        tasks: stage.tasks.map((task, taskIndex) => ({
          number: task.number ?? taskIndex + 1,
          title: task.title,
          xp: task.xp ?? null,
          reading: task.reading ?? [],
          questions: (task.questions ?? []).map((question) => ({
            prompt: question.prompt,
            explanation: question.explanation ?? null,
            options: question.options.map((option) => option.label),
          })),
        })),
      })),
    };
  },
  publish: async (draftId: string, version: number, note: string, idempotencyKey: string) => {
    const result = await adminHttp.post<unknown>(
      `/catalog/drafts/${draftId}/publish`,
      { version, ...(note ? { note } : {}) },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return publishResultDtoSchema.parse(result.data);
  },
};
