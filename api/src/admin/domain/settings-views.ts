export type FlagKeyView = 'resume_analysis' | 'interview' | 'room_creation';

export interface FlagDescription {
  label: string;
  detail: string;
}

export interface FlagFacts {
  key: FlagKeyView;
  enabled: boolean;
  version: number;
  updatedAt: Date;
}

export interface FlagViewModel extends FlagDescription {
  key: FlagKeyView;
  enabled: boolean;
  version: number;
  updatedAt: string;
}

export function flagView(
  flag: FlagFacts,
  descriptions: Record<FlagKeyView, FlagDescription>,
): FlagViewModel {
  const description = descriptions[flag.key];
  return {
    key: flag.key,
    label: description.label,
    detail: description.detail,
    enabled: flag.enabled,
    version: flag.version,
    updatedAt: flag.updatedAt.toISOString(),
  };
}

export interface PartnerFacts {
  id: string;
  name: string;
  url: string;
  active: boolean;
  materials: number;
  version: number;
}

export function partnerView(partner: PartnerFacts): PartnerFacts {
  return {
    id: partner.id,
    name: partner.name,
    url: partner.url,
    active: partner.active,
    materials: partner.materials,
    version: partner.version,
  };
}

export type NoticeStatusView = 'draft' | 'published' | 'retired';

export interface NoticeFacts {
  id: string;
  title: string;
  text: string;
  status: NoticeStatusView;
  version: number;
  publishedAt: Date | null;
  retiredAt: Date | null;
}

export interface NoticeViewModel {
  id: string;
  title: string;
  text: string;
  status: NoticeStatusView;
  version: number;
  publishedAt: string | null;
  retiredAt: string | null;
}

export function noticeView(notice: NoticeFacts): NoticeViewModel {
  return {
    id: notice.id,
    title: notice.title,
    text: notice.text,
    status: notice.status,
    version: notice.version,
    publishedAt: notice.publishedAt?.toISOString() ?? null,
    retiredAt: notice.retiredAt?.toISOString() ?? null,
  };
}
