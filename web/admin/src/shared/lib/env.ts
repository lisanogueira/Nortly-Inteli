import { z } from 'zod';

const envSchema = z.object({
  VITE_API_URL: z.string().min(1).default('/api'),
});

const parsed = envSchema.parse(import.meta.env);

export const adminEnv = {
  apiUrl: parsed.VITE_API_URL,
  apiMock: __ADMIN_API_MOCK__,
} as const;
