import { z } from 'zod';

export const flagDtoSchema = z.object({
  key: z.enum(['resume_analysis', 'interview', 'room_creation']),
  label: z.string(),
  detail: z.string(),
  enabled: z.boolean(),
  version: z.number(),
  updatedAt: z.string(),
});

export const partnerDtoSchema = z.object({
  id: z.string(),
  name: z.string(),
  url: z.string(),
  active: z.boolean(),
  materials: z.number(),
  version: z.number(),
});

export const noticeDtoSchema = z.object({
  id: z.string(),
  title: z.string(),
  text: z.string(),
  status: z.enum(['draft', 'published', 'retired']),
  version: z.number(),
  publishedAt: z.string().nullable(),
  retiredAt: z.string().nullable(),
});

export const settingsDtoSchema = z.object({
  flags: z.array(flagDtoSchema),
  partners: z.array(partnerDtoSchema),
  notices: z.array(noticeDtoSchema),
});

export type SettingsDto = z.infer<typeof settingsDtoSchema>;
