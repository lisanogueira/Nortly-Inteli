import { z } from 'zod';
import { productRules } from '../../config/product-rules';

const maxEmailLength = 254;
const maxPasswordLength = 1024;

export const loginBodySchema = z.object({
  email: z.string().trim().max(maxEmailLength).pipe(z.email()),
  password: z.string().max(maxPasswordLength),
});

export type LoginBody = z.output<typeof loginBodySchema>;

export const forgotPasswordBodySchema = z.object({ email: z.string().trim().pipe(z.email()) });

export type ForgotPasswordBody = z.output<typeof forgotPasswordBodySchema>;

export const resetPasswordBodySchema = z.object({
  token: z.string().min(1).max(256),
  password: z.string().min(productRules.passwordMinLength).max(maxPasswordLength),
});

export type ResetPasswordBody = z.output<typeof resetPasswordBodySchema>;

export const oauthProviderSchema = z.enum(['google', 'github']);

export type OAuthProviderParam = z.output<typeof oauthProviderSchema>;

export const userResponseSchema = z.object({
  user: z.object({
    id: z.string(),
    name: z.string(),
    email: z.string(),
    provider: z.enum(['email', 'google', 'github']),
    onboardingCompleted: z.boolean(),
    plan: z.enum(['free', 'paid']),
  }),
});

export type UserResponse = z.output<typeof userResponseSchema>;
