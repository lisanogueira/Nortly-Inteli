import { z } from 'zod';
import type {
  ApplicationInput,
  MentorBioFormValues,
  MentorTrail,
  MentorTrailState,
  MentorshipState,
  TrailFormValues,
} from '../interfaces/mentorship.interface';

export const mentorshipStatusSchema = z.enum(['none', 'pending', 'verified', 'refused']);

export const mentorshipStateSchema = z.object({
  status: mentorshipStatusSchema,
  linkedinUrl: z.string().nullable(),
  jobTitle: z.string().nullable(),
  bio: z.string().nullable(),
  submittedAt: z.string().nullable(),
  retryAvailableAt: z.string().nullable(),
  reviewBusinessDays: z.number(),
  retryDays: z.number(),
}) satisfies z.ZodType<MentorshipState>;

export const trailCareerSchema = z.string().min(1);

export const mentorTrailSchema = z.object({
  id: z.string(),
  name: z.string(),
  career: trailCareerSchema,
  steps: z.array(z.string()),
  status: z.enum(['review', 'approved', 'adjust', 'refused']),
  submittedAt: z.string(),
}) satisfies z.ZodType<MentorTrail>;

export const mentorTrailStateSchema = z.object({
  trail: mentorTrailSchema.nullable(),
}) satisfies z.ZodType<MentorTrailState>;

export const applicationFormSchema = z.object({
  linkedinUrl: z
    .string()
    .trim()
    .regex(
      /^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]{3,}\/?$/i,
      'Use o link do seu perfil.',
    ),
  jobTitle: z
    .string()
    .trim()
    .min(3, 'Escreva o seu cargo atual.')
    .max(80, 'Use até 80 caracteres.'),
  reason: z.string().trim().min(10, 'Conte em poucas linhas como pode ajudar.').max(500),
  consent: z.boolean().refine((value) => value, 'Confirme para continuar.'),
}) satisfies z.ZodType<ApplicationInput>;

export const trailFormSchema = z.object({
  name: z.string().trim().min(3, 'Dê um nome para a trilha.').max(80, 'Use até 80 caracteres.'),
  career: trailCareerSchema,
  steps: z
    .array(z.object({ title: z.string().trim().max(80, 'Use até 80 caracteres.') }))
    .refine((steps) => steps.some((step) => step.title.length > 0), 'Adicione ao menos uma etapa.'),
}) satisfies z.ZodType<TrailFormValues>;

export const mentorBioFormSchema = z.object({
  bio: z.string().trim().min(1, 'Escreva sua bio.').max(600, 'Use até 600 caracteres.'),
}) satisfies z.ZodType<MentorBioFormValues>;
