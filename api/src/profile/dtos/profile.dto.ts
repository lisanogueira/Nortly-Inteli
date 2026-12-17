import { z } from 'zod';

export const privacySettingsSchema = z.object({
  showAvatar: z.boolean(),
  showCareer: z.boolean(),
  showJobTitle: z.boolean(),
  showLevelStreak: z.boolean(),
  showStickers: z.boolean(),
  showLinkedin: z.boolean(),
  showGithub: z.boolean(),
  showRanking: z.boolean(),
});

export const privacyPatchSchema = privacySettingsSchema.partial();

export type PrivacyPatch = z.output<typeof privacyPatchSchema>;

export const situationValues = ['studying', 'other-area', 'restarting', 'first-contact'] as const;

export const situationSchema = z.enum(situationValues);

export const targetCourseValues = [
  'adm-tech',
  'ciencia-computacao',
  'engenharia-computacao',
  'engenharia-software',
  'sistemas-informacao',
  'undecided',
] as const;

export const targetCourseSchema = z.enum(targetCourseValues);

export type TargetCourse = z.output<typeof targetCourseSchema>;

const githubHandlePattern = /^(@|(https?:\/\/)?(www\.)?(github\.com\/)?)[A-Za-z0-9-]{1,39}\/?$/;
const githubHandlePrefix = /^(@|(https?:\/\/)?(www\.)?(github\.com\/)?)/;

export const connectBodySchema = z.object({
  handle: z
    .string()
    .trim()
    .regex(githubHandlePattern)
    .transform((value) => value.replace(githubHandlePrefix, '').replace(/\/$/, '')),
});

export type ConnectBody = z.output<typeof connectBodySchema>;

export const connectionsSchema = z.object({
  linkedin: z.string().nullable(),
  github: z.string().nullable(),
});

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
  targetCourse: targetCourseSchema.nullable(),
  connections: connectionsSchema,
  maxNotificationsPerDay: z.number(),
});

export type ProfileOverview = z.output<typeof profileOverviewSchema>;

export const aboutBodySchema = z.object({
  situation: situationSchema,
  jobTitle: z.string().trim().max(80),
  targetCourse: targetCourseSchema.nullable().optional(),
});

export const avatarBodySchema = z.object({ image: z.string() });

export type AvatarBody = z.output<typeof avatarBodySchema>;

export const avatarSchema = z.object({ avatarUrl: z.string().nullable() });

export type AvatarView = z.output<typeof avatarSchema>;

export type AboutBody = z.output<typeof aboutBodySchema>;

export type PrivacySettingsView = z.output<typeof privacySettingsSchema>;

export type Connections = z.output<typeof connectionsSchema>;
