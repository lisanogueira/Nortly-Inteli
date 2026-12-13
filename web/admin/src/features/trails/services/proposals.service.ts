import { adminHttp } from '@admin/shared/lib/http';
import {
  proposalDetailDtoSchema,
  proposalListPageDtoSchema,
  type ProposalDetailDto,
} from '../schemas/proposal.schema';
import { draftViewSchema } from '../schemas/draft.schema';
import type { DraftView } from '../interfaces/draft.interface';
import type {
  ProposalDecisionBody,
  ProposalDetail,
  ProposalListFilters,
  ProposalListPage,
} from '../interfaces/proposal.interface';

function toDetail(dto: ProposalDetailDto): ProposalDetail {
  const feedback = dto.decisions.find((entry) => entry.message !== null);
  const needsFeedback = dto.status === 'adjust' || dto.status === 'refused';
  return {
    ...dto,
    decidable: dto.status === 'review',
    convertible: dto.status === 'approved' && dto.draftId === null,
    lastMessage: needsFeedback ? (feedback?.message ?? null) : null,
  };
}

export const proposalsService = {
  list: async (filters: ProposalListFilters, cursor: string | null): Promise<ProposalListPage> => {
    const result = await adminHttp.get<unknown>('/mentor-trails', {
      params: { status: filters.status, limit: 20, ...(cursor ? { cursor } : {}) },
    });
    return proposalListPageDtoSchema.parse(result.data);
  },
  detail: async (id: string): Promise<ProposalDetail> => {
    const result = await adminHttp.get<unknown>(`/mentor-trails/${id}`);
    return toDetail(proposalDetailDtoSchema.parse(result.data));
  },
  decide: async (id: string, body: ProposalDecisionBody): Promise<ProposalDetail> => {
    const result = await adminHttp.post<unknown>(`/mentor-trails/${id}/decision`, body);
    return toDetail(proposalDetailDtoSchema.parse(result.data));
  },
  convert: async (id: string, version: number, idempotencyKey: string): Promise<DraftView> => {
    const result = await adminHttp.post<unknown>(
      `/mentor-trails/${id}/draft`,
      { version },
      { headers: { 'Idempotency-Key': idempotencyKey } },
    );
    return draftViewSchema.parse(result.data);
  },
  undo: async (id: string, decisionId: string, version: number): Promise<ProposalDetail> => {
    const result = await adminHttp.post<unknown>(`/mentor-trails/${id}/decision/undo`, {
      decisionId,
      version,
    });
    return toDetail(proposalDetailDtoSchema.parse(result.data));
  },
};
