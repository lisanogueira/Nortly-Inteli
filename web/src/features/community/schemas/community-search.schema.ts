import { z } from 'zod';

export const communitySearchSchema = z.object({
  aba: z.enum(['conversas', 'salas', 'mentores']).optional(),
});
