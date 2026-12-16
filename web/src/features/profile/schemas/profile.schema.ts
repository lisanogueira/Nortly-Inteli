import { stickerIdSchema } from '@/features/album';
import { z } from 'zod';
import type {
  AboutFormValues,
  GithubConnectFormValues,
  PrivacySettings,
  ProfileConnections,
  ProfileOverview,
  StickerShelf,
} from '../interfaces/profile.interface';

export const privacySettingsSchema = z.object({
  showAvatar: z.boolean(),
  showCareer: z.boolean(),
  showJobTitle: z.boolean(),
  showLevelStreak: z.boolean(),
  showStickers: z.boolean(),
  showLinkedin: z.boolean(),
  showGithub: z.boolean(),
  showRanking: z.boolean(),
}) satisfies z.ZodType<PrivacySettings>;

export const situationSchema = z.enum(['studying', 'other-area', 'restarting', 'first-contact']);

export const targetCourseSchema = z.enum([
  'adm-tech',
  'ciencia-computacao',
  'engenharia-computacao',
  'engenharia-software',
  'sistemas-informacao',
  'undecided',
]);

export const githubConnectFormSchema = z.object({
  handle: z
    .string()
    .trim()
    .regex(/^(@|(https?:\/\/)?(www\.)?(github\.com\/)?)[A-Za-z0-9-]{1,39}\/?$/),
}) satisfies z.ZodType<GithubConnectFormValues>;

export const connectionsSchema = z.object({
  linkedin: z.string().nullable(),
  github: z.string().nullable(),
}) satisfies z.ZodType<ProfileConnections>;

export const profileOverviewSchema = z.object({
  name: z.string(),
  avatarUrl: z.string().nullable(),
  plan: z.enum(['free', 'paid']),
  privacy: privacySettingsSchema,
  preview: z.object({
    careerName: z.string(),
    level: z.number(),
    streakDays: z.number(),
    xpTotal: z.number(),
    xpToNextLevel: z.number(),
  }),
  situation: situationSchema.nullable(),
  jobTitle: z.string(),
  targetCourse: targetCourseSchema.nullable().catch(null),
  connections: connectionsSchema,
  maxNotificationsPerDay: z.number(),
}) satisfies z.ZodType<ProfileOverview>;

export const avatarSchema = z.object({ avatarUrl: z.string().nullable() });

export const aboutFormSchema = z.object({
  situation: situationSchema.nullable().refine((value) => value !== null, 'Escolha uma opção.'),
  jobTitle: z.string().trim().max(80, 'Use até 80 caracteres.'),
  targetCourse: targetCourseSchema.nullable(),
}) satisfies z.ZodType<AboutFormValues>;

const albumResponseSchema = z.object({
  stickers: z.array(
    z.object({
      id: stickerIdSchema,
      group: z.enum(['habit', 'study', 'community', 'ai']),
      unlocked: z.boolean(),
    }),
  ),
  total: z.number(),
});

export const stickerShelfSchema = albumResponseSchema.transform((album): StickerShelf => ({
  unlocked: album.stickers
    .filter((sticker) => sticker.unlocked)
    .map(({ id, group }) => ({ id, group })),
  total: album.total,
}));
