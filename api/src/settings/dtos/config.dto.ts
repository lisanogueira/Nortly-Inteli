import { z } from 'zod';

export const publicConfigSchema = z.strictObject({
  notice: z
    .strictObject({
      id: z.string(),
      title: z.string(),
      text: z.string(),
      publishedAt: z.string(),
    })
    .nullable(),
});

export type PublicConfig = z.output<typeof publicConfigSchema>;
