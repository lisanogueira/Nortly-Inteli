import { z } from 'zod';
const featureFlagKeys = ['resume_analysis', 'interview', 'room_creation'] as const;

export const flagViewSchema = z.strictObject({
  key: z.enum(featureFlagKeys),
  label: z.string(),
  detail: z.string(),
  enabled: z.boolean(),
  version: z.number(),
  updatedAt: z.string(),
});

export type FlagView = z.output<typeof flagViewSchema>;

export const partnerViewSchema = z.strictObject({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  active: z.boolean(),
  materials: z.number(),
  version: z.number(),
});

export type PartnerView = z.output<typeof partnerViewSchema>;

export const noticeViewSchema = z.strictObject({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  status: z.enum(['draft', 'published', 'retired']),
  version: z.number(),
  publishedAt: z.string().nullable(),
  retiredAt: z.string().nullable(),
});

export type NoticeView = z.output<typeof noticeViewSchema>;

export const settingsSchema = z.strictObject({
  flags: z.array(flagViewSchema),
  partners: z.array(partnerViewSchema),
  notices: z.array(noticeViewSchema),
});

export type Settings = z.output<typeof settingsSchema>;

const reasonSchema = z.string().trim().min(8).max(500);
const versionSchema = z.number().int().min(1);

export const flagKeyParamSchema = z.enum(featureFlagKeys);

export const flagBodySchema = z.object({
  enabled: z.boolean(),
  reason: reasonSchema,
  version: versionSchema,
});

export type FlagBody = z.output<typeof flagBodySchema>;

const partnerNameSchema = z.string().trim().min(2).max(80);
const partnerUrlSchema = z
  .string()
  .trim()
  .max(2048)
  .pipe(z.url({ protocol: /^https$/ }));

export const partnerIdParamSchema = z.string().min(1).max(64);

export const partnerCreateBodySchema = z.object({
  name: partnerNameSchema,
  url: partnerUrlSchema,
});

export type PartnerCreateBody = z.output<typeof partnerCreateBodySchema>;

export const partnerUpdateBodySchema = z
  .object({
    name: partnerNameSchema.optional(),
    url: partnerUrlSchema.optional(),
    active: z.boolean().optional(),
    version: versionSchema,
  })
  .refine(
    (body) => body.name !== undefined || body.url !== undefined || body.active !== undefined,
    { message: 'Send at least one of name, url or active' },
  );

export type PartnerUpdateBody = z.output<typeof partnerUpdateBodySchema>;

const noticeTitleSchema = z.string().trim().min(3).max(100);
const noticeTextSchema = z.string().trim().min(5).max(500);

export const noticeIdParamSchema = z.string().min(1).max(64);

export const noticeCreateBodySchema = z.object({
  title: noticeTitleSchema,
  text: noticeTextSchema,
});

export type NoticeCreateBody = z.output<typeof noticeCreateBodySchema>;

export const noticeUpdateBodySchema = z
  .object({
    title: noticeTitleSchema.optional(),
    text: noticeTextSchema.optional(),
    version: versionSchema,
  })
  .refine((body) => body.title !== undefined || body.text !== undefined, {
    message: 'Send at least one of title or text',
  });

export type NoticeUpdateBody = z.output<typeof noticeUpdateBodySchema>;

export const noticeVersionBodySchema = z.object({ version: versionSchema });

export type NoticeVersionBody = z.output<typeof noticeVersionBodySchema>;
