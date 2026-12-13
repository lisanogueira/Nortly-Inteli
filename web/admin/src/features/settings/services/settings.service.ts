import { adminHttp } from '@admin/shared/lib/http';
import {
  flagDtoSchema,
  noticeDtoSchema,
  partnerDtoSchema,
  settingsDtoSchema,
  type SettingsDto,
} from '../schemas/settings.schema';
import type {
  FeatureFlag,
  FlagKey,
  FlagUpdateBody,
  Notice,
  NoticeUpdateBody,
  NoticeValues,
  Partner,
  PartnerUpdateBody,
  PartnerValues,
  Settings,
} from '../interfaces/settings.interface';

function byPublication(first: Notice, second: Notice): number {
  return (second.retiredAt ?? '').localeCompare(first.retiredAt ?? '');
}

function toSettings(dto: SettingsDto): Settings {
  return {
    flags: dto.flags,
    partners: dto.partners,
    published: dto.notices.find((notice) => notice.status === 'published') ?? null,
    drafts: dto.notices.filter((notice) => notice.status === 'draft'),
    retired: dto.notices.filter((notice) => notice.status === 'retired').sort(byPublication),
  };
}

const headers = (key: string) => ({ headers: { 'Idempotency-Key': key } });

export const settingsService = {
  get: async (): Promise<Settings> => {
    const result = await adminHttp.get<unknown>('/settings');
    return toSettings(settingsDtoSchema.parse(result.data));
  },
  updateFlag: async (flagKey: FlagKey, body: FlagUpdateBody, key: string): Promise<FeatureFlag> => {
    const result = await adminHttp.put<unknown>(`/settings/flags/${flagKey}`, body, headers(key));
    return flagDtoSchema.parse(result.data);
  },
  createPartner: async (values: PartnerValues, key: string): Promise<Partner> => {
    const result = await adminHttp.post<unknown>('/settings/partners', values, headers(key));
    return partnerDtoSchema.parse(result.data);
  },
  updatePartner: async (
    partnerId: string,
    body: PartnerUpdateBody,
    key: string,
  ): Promise<Partner> => {
    const result = await adminHttp.put<unknown>(
      `/settings/partners/${partnerId}`,
      body,
      headers(key),
    );
    return partnerDtoSchema.parse(result.data);
  },
  createNotice: async (values: NoticeValues, key: string): Promise<Notice> => {
    const result = await adminHttp.post<unknown>('/settings/notices', values, headers(key));
    return noticeDtoSchema.parse(result.data);
  },
  updateNotice: async (noticeId: string, body: NoticeUpdateBody, key: string): Promise<Notice> => {
    const result = await adminHttp.put<unknown>(
      `/settings/notices/${noticeId}`,
      body,
      headers(key),
    );
    return noticeDtoSchema.parse(result.data);
  },
  publishNotice: async (noticeId: string, version: number, key: string): Promise<Notice> => {
    const result = await adminHttp.post<unknown>(
      `/settings/notices/${noticeId}/publish`,
      { version },
      headers(key),
    );
    return noticeDtoSchema.parse(result.data);
  },
  retireNotice: async (noticeId: string, version: number, key: string): Promise<Notice> => {
    const result = await adminHttp.post<unknown>(
      `/settings/notices/${noticeId}/retire`,
      { version },
      headers(key),
    );
    return noticeDtoSchema.parse(result.data);
  },
};
