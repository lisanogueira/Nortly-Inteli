import { z } from 'zod';
import { draftViewSchema } from './draft.schema';

export const careerDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  published: z.boolean(),
  position: z.number(),
  currentRevision: z
    .object({ id: z.string(), number: z.number(), publishedAt: z.string() })
    .nullable(),
  enrolledCount: z.number(),
  openDrafts: z.number(),
});

export const revisionDtoSchema = z.object({
  id: z.string(),
  number: z.number(),
  status: z.enum(['published', 'superseded']),
  publishedAt: z.string(),
  publishedBy: z.object({ id: z.string(), name: z.string() }).nullable(),
  enrolledCount: z.number(),
});

export const careerListDtoSchema = z.array(careerDtoSchema);

export const careerDetailDtoSchema = careerDtoSchema.extend({
  revisions: z.array(revisionDtoSchema),
  drafts: z.array(draftViewSchema),
});

export const publishResultDtoSchema = z.object({
  career: careerDtoSchema,
  revision: revisionDtoSchema,
});

export type CareerDto = z.infer<typeof careerDtoSchema>;
export type CareerDetailDto = z.infer<typeof careerDetailDtoSchema>;
export type RevisionDto = z.infer<typeof revisionDtoSchema>;

export const careerFormSchema = z.object({
  name: z.string().trim().min(2).max(80),
});

export type CareerForm = z.infer<typeof careerFormSchema>;

export const unpublishFormSchema = z.object({ reason: z.string().trim().min(8).max(500) });

export type UnpublishForm = z.infer<typeof unpublishFormSchema>;
