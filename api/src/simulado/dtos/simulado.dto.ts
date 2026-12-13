import { z } from 'zod';

export const submitBlockSchema = z.object({
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1).max(40),
        choice: z.number().int().min(0).max(4).nullable(),
      }),
    )
    .max(8),
  discardedId: z.string().min(1).max(40).nullable(),
});

export type SubmitBlockBody = z.infer<typeof submitBlockSchema>;

export const blockNumberSchema = z.coerce.number().int().min(1).max(4);
