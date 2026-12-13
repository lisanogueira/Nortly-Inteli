import { z } from 'zod';

const statusSchema = z.enum(['review', 'approved', 'adjust', 'refused']);

const listItemSchema = z.object({
  id: z.string(),
  name: z.string(),
  status: statusSchema,
  mentor: z.object({ id: z.string(), name: z.string() }),
  career: z.object({ id: z.string(), name: z.string() }),
  submittedAt: z.string(),
  decidedAt: z.string().nullable(),
  version: z.number(),
});

export const proposalListPageDtoSchema = z.object({
  items: z.array(listItemSchema),
  nextCursor: z.string().nullable(),
});

export const proposalDetailDtoSchema = listItemSchema.extend({
  steps: z.array(z.string()),
  previous: z.array(z.object({ id: z.string(), submittedAt: z.string(), status: z.string() })),
  decisions: z.array(
    z.object({
      id: z.string(),
      decision: z.string(),
      message: z.string().nullable(),
      actor: z.object({ id: z.string(), name: z.string().nullable() }),
      decidedAt: z.string(),
    }),
  ),
  draftId: z.string().nullable(),
  undo: z.object({ decisionId: z.string(), until: z.string() }).nullable(),
});

export type ProposalDetailDto = z.infer<typeof proposalDetailDtoSchema>;

export const proposalFormSchema = z.object({
  message: z.string().trim().max(1000),
});

export type ProposalForm = z.infer<typeof proposalFormSchema>;

export const alreadyConvertedSchema = z.object({ draftId: z.string() });
