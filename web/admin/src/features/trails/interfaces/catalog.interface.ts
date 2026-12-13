import type { DraftView } from './draft.interface';

export interface CurrentRevision {
  id: string;
  number: number;
  publishedAt: string;
}

export type CareerState = 'live' | 'paused' | 'preparing';

export interface CareerItem {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: CurrentRevision | null;
  enrolledCount: number;
  openDrafts: number;
  state: CareerState;
}

export interface RevisionItem {
  id: string;
  number: number;
  status: 'published' | 'superseded';
  publishedAt: string;
  publishedBy: { id: string; name: string } | null;
  enrolledCount: number;
  current: boolean;
}

export interface CareerDetail extends CareerItem {
  revisions: RevisionItem[];
  drafts: DraftView[];
}
