import { adminHttp } from '@admin/shared/lib/http';
import {
  careerDetailDtoSchema,
  careerDtoSchema,
  careerListDtoSchema,
  type CareerDetailDto,
  type CareerDto,
} from '../schemas/catalog.schema';
import { draftViewSchema } from '../schemas/draft.schema';
import type { CareerDetail, CareerItem } from '../interfaces/catalog.interface';
import type { DraftView } from '../interfaces/draft.interface';

function toCareer(dto: CareerDto): CareerItem {
  return {
    ...dto,
    state: dto.currentRevision === null ? 'preparing' : dto.published ? 'live' : 'paused',
  };
}

function toDetail(dto: CareerDetailDto): CareerDetail {
  const currentId = dto.currentRevision?.id ?? null;
  return {
    ...toCareer(dto),
    revisions: [...dto.revisions]
      .sort((first, second) => second.number - first.number)
      .map((revision) => ({ ...revision, current: revision.id === currentId })),
    drafts: dto.drafts,
  };
}

export const catalogService = {
  careers: async (): Promise<CareerItem[]> => {
    const result = await adminHttp.get<unknown>('/catalog/careers');
    return careerListDtoSchema.parse(result.data).map(toCareer);
  },
  career: async (careerId: string): Promise<CareerDetail> => {
    const result = await adminHttp.get<unknown>(`/catalog/careers/${careerId}`);
    return toDetail(careerDetailDtoSchema.parse(result.data));
  },
  createCareer: async (name: string): Promise<CareerItem> => {
    const result = await adminHttp.post<unknown>('/catalog/careers', { name });
    return toCareer(careerDtoSchema.parse(result.data));
  },
  unpublish: async (
    careerId: string,
    reason: string,
    idempotencyKey: string,
  ): Promise<CareerItem> => {
    const result = await adminHttp.post<unknown>(
      `/catalog/careers/${careerId}/unpublish`,
      { reason },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return toCareer(careerDtoSchema.parse(result.data));
  },
  republish: async (careerId: string, idempotencyKey: string): Promise<CareerItem> => {
    const result = await adminHttp.post<unknown>(
      `/catalog/careers/${careerId}/republish`,
      undefined,
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return toCareer(careerDtoSchema.parse(result.data));
  },
  createDraft: async (careerId: string, fromRevisionId?: string): Promise<DraftView> => {
    const result = await adminHttp.post<unknown>(
      `/catalog/careers/${careerId}/drafts`,
      fromRevisionId ? { fromRevisionId } : {},
    );
    return draftViewSchema.parse(result.data);
  },
};
