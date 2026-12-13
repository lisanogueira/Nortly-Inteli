import { z } from 'zod';
import type { User } from '../interfaces/user.interface';

export const userSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  provider: z.enum(['email', 'google', 'github']),
  onboardingCompleted: z.boolean(),
  plan: z.enum(['free', 'paid']),
}) satisfies z.ZodType<User>;

export const userResponseSchema = z.object({ user: userSchema });
