import { adminHttp } from '@admin/shared/lib/http';
import {
  caseDetailDtoSchema,
  caseListPageDtoSchema,
  caseReasons,
  type CaseDetailDto,
  type CaseListItemDto,
} from '../schemas/case.schema';
import type {
  CaseDecisionBody,
  CaseDetail,
  CaseListFilters,
  CaseListItem,
  CaseListPage,
} from '../interfaces/case.interface';

function toListItem(dto: CaseListItemDto): CaseListItem {
  return { ...dto, overdue: dto.status === 'open' && Date.parse(dto.dueAt) < Date.now() };
}

function toDetail(dto: CaseDetailDto): CaseDetail {
  const { reasons, ...rest } = dto;
  return {
    ...toListItem(rest),
    reasons: caseReasons
      .map((reason) => ({ reason, count: reasons[reason] }))
      .filter((entry) => entry.count > 0)
      .sort((left, right) => right.count - left.count),
    target: dto.target,
    authorHistory: dto.authorHistory,
    decisions: dto.decisions,
    allowedActions: dto.allowedActions,
    undo: dto.undo,
  };
}

export const casesService = {
  list: async (filters: CaseListFilters, cursor: string | null): Promise<CaseListPage> => {
    const result = await adminHttp.get<unknown>('/cases', {
      params: {
        status: filters.status,
        limit: 20,
        ...(filters.targetType ? { targetType: filters.targetType } : {}),
        ...(filters.overdue ? { overdue: true } : {}),
        ...(cursor ? { cursor } : {}),
      },
    });
    const page = caseListPageDtoSchema.parse(result.data);
    return { items: page.items.map(toListItem), nextCursor: page.nextCursor };
  },
  detail: async (caseId: string): Promise<CaseDetail> => {
    const result = await adminHttp.get<unknown>(`/cases/${caseId}`);
    return toDetail(caseDetailDtoSchema.parse(result.data));
  },
  decide: async (caseId: string, body: CaseDecisionBody): Promise<CaseDetail> => {
    const result = await adminHttp.post<unknown>(`/cases/${caseId}/decision`, body);
    return toDetail(caseDetailDtoSchema.parse(result.data));
  },
  undo: async (caseId: string, decisionId: string, version: number): Promise<CaseDetail> => {
    const result = await adminHttp.post<unknown>(`/cases/${caseId}/decision/undo`, {
      decisionId,
      version,
    });
    return toDetail(caseDetailDtoSchema.parse(result.data));
  },
};
