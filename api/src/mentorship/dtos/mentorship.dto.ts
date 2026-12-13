import { z } from 'zod';
import { productRules } from '../../config/product-rules';

export const mentorshipStateSchema = z.object({
  status: z.enum(['none', 'pending', 'verified', 'refused']),
  linkedinUrl: z.string().nullable(),
  jobTitle: z.string().nullable(),
  bio: z.string().nullable(),
  submittedAt: z.string().nullable(),
  retryAvailableAt: z.string().nullable(),
  reviewBusinessDays: z.number(),
  retryDays: z.number(),
  decisionReason: z.string().nullable(),
});

export type MentorshipState = z.output<typeof mentorshipStateSchema>;

export const mentorTrailSchema = z.object({
  id: z.string(),
  name: z.string(),
  career: z.string(),
  steps: z.array(z.string()),
  status: z.enum(['review', 'approved', 'adjust', 'refused']),
  submittedAt: z.string(),
});

export const mentorTrailStateSchema = z.object({
  trail: mentorTrailSchema.nullable(),
  decisionMessage: z.string().nullable(),
});

export type MentorTrailState = z.output<typeof mentorTrailStateSchema>;

export const applicationBodySchema = z.object({
  linkedinUrl: z
    .string()
    .trim()
    .regex(/^(https?:\/\/)?([a-z]{2,3}\.)?linkedin\.com\/in\/[\w%-]{3,}\/?$/i),
  jobTitle: z.string().trim().min(3).max(80),
  reason: z.string().trim().min(10).max(500),
  consent: z.literal(true),
});

export type ApplicationBody = z.output<typeof applicationBodySchema>;

export const trailBodySchema = z.object({
  name: z.string().trim().min(3).max(80),
  career: z.string().min(1),
  steps: z.array(z.string().trim().min(1).max(80)).min(1).max(12),
});

export type TrailBody = z.output<typeof trailBodySchema>;

export const mentorBioBodySchema = z.object({
  bio: z.string().trim().min(1).max(productRules.mentorBioMaxLength),
});

export type MentorBioBody = z.output<typeof mentorBioBodySchema>;
