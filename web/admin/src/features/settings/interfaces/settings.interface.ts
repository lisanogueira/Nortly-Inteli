export type FlagKey = 'resume_analysis' | 'interview' | 'room_creation';
export type NoticeStatus = 'draft' | 'published' | 'retired';

export interface FeatureFlag {
  key: FlagKey;
  label: string;
  detail: string;
  enabled: boolean;
  version: number;
  updatedAt: string;
}

export interface Partner {
  id: string;
  name: string;
  url: string;
  active: boolean;
  materials: number;
  version: number;
}

export interface Notice {
  id: string;
  title: string;
  text: string;
  status: NoticeStatus;
  version: number;
  publishedAt: string | null;
  retiredAt: string | null;
}

export interface Settings {
  flags: FeatureFlag[];
  partners: Partner[];
  published: Notice | null;
  drafts: Notice[];
  retired: Notice[];
}

export interface PartnerValues {
  name: string;
  url: string;
}

export interface NoticeValues {
  title: string;
  text: string;
}

export interface FlagChange {
  flag: FeatureFlag;
  enabled: boolean;
}

export interface FlagUpdateBody {
  enabled: boolean;
  reason: string;
  version: number;
}

export interface PartnerUpdateBody {
  name?: string;
  url?: string;
  active?: boolean;
  version: number;
}

export interface NoticeUpdateBody {
  title?: string;
  text?: string;
  version: number;
}
