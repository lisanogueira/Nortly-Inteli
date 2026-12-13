import { z } from 'zod';

export const reviewsSchema = z.object({
  mentorships: z.array(
    z.object({
      userId: z.string(),
      name: z.string(),
      email: z.string(),
      linkedinUrl: z.string(),
      jobTitle: z.string(),
      reason: z.string(),
      submittedAt: z.string(),
    }),
  ),
  trails: z.array(
    z.object({
      id: z.string(),
      mentorId: z.string(),
      mentorName: z.string(),
      name: z.string(),
      careerId: z.string(),
      steps: z.array(z.string()),
      submittedAt: z.string(),
    }),
  ),
});

export type Reviews = z.output<typeof reviewsSchema>;
