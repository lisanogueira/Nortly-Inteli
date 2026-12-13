import { z } from 'zod';

const userStatusSchema = z.enum(['open', 'suspended', 'banned', 'closed']);
const planSchema = z.enum(['free', 'paid']);

export const userListQuerySchema = z.object({
  q: z.string().trim().min(3).max(100).optional(),
  status: userStatusSchema.optional(),
  cursor: z.string().min(1).max(512).optional(),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});

export interface UserListQuery {
  q?: string | undefined;
  status?: z.output<typeof userStatusSchema> | undefined;
  cursor?: string | undefined;
  limit: number;
}

export const adminUserItemSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  email: z.string(),
  plan: planSchema,
  status: userStatusSchema,
  createdAt: z.string(),
  version: z.number(),
});

export type AdminUserItem = z.output<typeof adminUserItemSchema>;

export const adminUserListSchema = z.strictObject({
  items: z.array(adminUserItemSchema),
  nextCursor: z.string().nullable(),
});

export type AdminUserList = z.output<typeof adminUserListSchema>;

export const userIdParamSchema = z.string().min(1).max(64);

export const adminUserDetailSchema = adminUserItemSchema.extend({
  career: z.strictObject({ id: z.string(), name: z.string() }).nullable(),
  onboardingCompleted: z.boolean(),
  sanctions: z.array(
    z.strictObject({
      id: z.string(),
      kind: z.enum(['suspension', 'ban']),
      reason: z.string(),
      startsAt: z.string(),
      endsAt: z.string().nullable(),
      liftedAt: z.string().nullable(),
    }),
  ),
  cases: z.array(
    z.strictObject({
      id: z.string(),
      targetType: z.string(),
      resolution: z.string().nullable(),
      openedAt: z.string(),
    }),
  ),
  purgeAt: z.string().nullable(),
});

export type AdminUserDetail = z.output<typeof adminUserDetailSchema>;

const reasonTextSchema = z.string().trim().min(8).max(500);
const versionSchema = z.number().int().min(1);

export const suspensionBodySchema = z.object({
  days: z.number().int().min(1).max(30),
  reason: reasonTextSchema,
  version: versionSchema,
});

export type SuspensionBody = z.output<typeof suspensionBodySchema>;

export const reactivationBodySchema = z.object({
  reason: reasonTextSchema,
  version: versionSchema,
});

export type ReactivationBody = z.output<typeof reactivationBodySchema>;

export const banBodySchema = z.object({
  reason: reasonTextSchema,
  confirmation: z.literal('BANIR'),
  version: versionSchema,
});

export type BanBody = z.output<typeof banBodySchema>;

export const deletionBodySchema = z.object({
  reason: reasonTextSchema,
  confirmation: z.literal('EXCLUIR'),
  version: versionSchema,
});

export type DeletionBody = z.output<typeof deletionBodySchema>;
