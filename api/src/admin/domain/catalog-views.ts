export interface CareerFacts {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: { id: string; number: number; publishedAt: Date } | null;
  enrolledCount: number;
  openDrafts: number;
}

export interface RevisionFacts {
  id: string;
  number: number;
  status: 'published' | 'superseded';
  publishedAt: Date;
  publishedBy: string | null;
}

export interface DraftFacts {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  version: number;
  updatedAt: Date;
  updatedBy: string;
}

export interface IssueView {
  path: (string | number)[];
  code: string;
  message: string;
}

export interface CareerAdminItemView {
  id: string;
  name: string;
  published: boolean;
  position: number;
  currentRevision: { id: string; number: number; publishedAt: string } | null;
  enrolledCount: number;
  openDrafts: number;
}

export interface RevisionItemView {
  id: string;
  number: number;
  status: 'published' | 'superseded';
  publishedAt: string;
  publishedBy: { id: string; name: string | null } | null;
  enrolledCount: number;
}

export interface CatalogDraftViewModel {
  id: string;
  careerId: string;
  basedOnRevisionId: string | null;
  sourceMentorTrailId: string | null;
  content: unknown;
  version: number;
  updatedAt: string;
  updatedBy: { id: string; name: string | null };
  issues: IssueView[];
}

export type NameLookup = ReadonlyMap<string, string>;

export function careerAdminItemView(career: CareerFacts): CareerAdminItemView {
  return {
    id: career.id,
    name: career.name,
    published: career.published,
    position: career.position,
    currentRevision: career.currentRevision && {
      id: career.currentRevision.id,
      number: career.currentRevision.number,
      publishedAt: career.currentRevision.publishedAt.toISOString(),
    },
    enrolledCount: career.enrolledCount,
    openDrafts: career.openDrafts,
  };
}

export function revisionItemView(
  revision: RevisionFacts,
  enrolledCount: number,
  names: NameLookup,
): RevisionItemView {
  return {
    id: revision.id,
    number: revision.number,
    status: revision.status,
    publishedAt: revision.publishedAt.toISOString(),
    publishedBy:
      revision.publishedBy === null
        ? null
        : { id: revision.publishedBy, name: names.get(revision.publishedBy) ?? null },
    enrolledCount,
  };
}

export function catalogDraftViewModel(
  draft: DraftFacts,
  content: unknown,
  issues: IssueView[],
  names: NameLookup,
): CatalogDraftViewModel {
  return {
    id: draft.id,
    careerId: draft.careerId,
    basedOnRevisionId: draft.basedOnRevisionId,
    sourceMentorTrailId: draft.sourceMentorTrailId,
    content,
    version: draft.version,
    updatedAt: draft.updatedAt.toISOString(),
    updatedBy: { id: draft.updatedBy, name: names.get(draft.updatedBy) ?? null },
    issues,
  };
}
