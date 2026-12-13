import { z } from 'zod';

const nameRef = z.strictObject({ id: z.string(), name: z.string().nullable() });

export const careerAdminItemSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  published: z.boolean(),
  position: z.number(),
  currentRevision: z
    .strictObject({ id: z.string(), number: z.number(), publishedAt: z.string() })
    .nullable(),
  enrolledCount: z.number(),
  openDrafts: z.number(),
});

export type CareerAdminItem = z.output<typeof careerAdminItemSchema>;

export const revisionItemSchema = z.strictObject({
  id: z.string(),
  number: z.number(),
  status: z.enum(['published', 'superseded']),
  publishedAt: z.string(),
  publishedBy: nameRef.nullable(),
  enrolledCount: z.number(),
});

export type RevisionItem = z.output<typeof revisionItemSchema>;

export const catalogDraftViewSchema = z.strictObject({
  id: z.string(),
  careerId: z.string(),
  basedOnRevisionId: z.string().nullable(),
  sourceMentorTrailId: z.string().nullable(),
  content: z.unknown(),
  version: z.number(),
  updatedAt: z.string(),
  updatedBy: nameRef,
  issues: z.array(
    z.strictObject({
      path: z.array(z.union([z.string(), z.number()])),
      code: z.string(),
      message: z.string(),
    }),
  ),
});

export type CatalogDraftView = z.output<typeof catalogDraftViewSchema>;

export const careerDetailSchema = careerAdminItemSchema.extend({
  revisions: z.array(revisionItemSchema),
  drafts: z.array(catalogDraftViewSchema),
});

export type CareerDetail = z.output<typeof careerDetailSchema>;

export const careerIdParamSchema = z.string().min(1).max(64);
export const draftIdParamSchema = z.string().min(1).max(64);

export const createCareerBodySchema = z.object({ name: z.string().trim().min(2).max(80) });

export type CreateCareerBody = z.output<typeof createCareerBodySchema>;

export const createDraftBodySchema = z.object({
  fromRevisionId: z.string().min(1).max(64).optional(),
});

export type CreateDraftBody = z.output<typeof createDraftBodySchema>;

export const discardDraftQuerySchema = z.object({
  version: z.coerce.number().int().min(1),
});

export type DiscardDraftQuery = z.output<typeof discardDraftQuerySchema>;

export const okSchema = z.strictObject({ ok: z.literal(true) });

export const publishDraftBodySchema = z.object({
  version: z.number().int().min(1),
  note: z.string().trim().min(1).max(500).optional(),
});

export type PublishDraftBody = z.output<typeof publishDraftBodySchema>;

export const publishResultSchema = z.strictObject({
  career: careerAdminItemSchema,
  revision: revisionItemSchema,
});

export type PublishResult = z.output<typeof publishResultSchema>;

export const unpublishBodySchema = z.object({ reason: z.string().trim().min(8).max(500) });

export type UnpublishBody = z.output<typeof unpublishBodySchema>;
