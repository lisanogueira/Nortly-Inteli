import { z } from 'zod';
import type { Catalog, Session } from '../interfaces/project-lab.interface';

const competency = z.enum(['colaboracao', 'comunicacao', 'pensamento-critico']);
const role = z.enum(['facilitador', 'guardiao-do-tempo', 'relator', 'questionador', 'solo']);

export const catalogSchema = z.object({
  challenges: z.array(
    z.object({
      id: z.string(),
      title: z.string(),
      theme: z.string(),
      context: z.string(),
      task: z.string(),
      constraints: z.array(z.string()),
      deliverable: z.string(),
    }),
  ),
  indicators: z.array(
    z.object({ id: z.string(), competency, text: z.string(), soloText: z.string() }),
  ),
}) satisfies z.ZodType<Catalog>;

export const sessionSchema = z.object({
  id: z.string(),
  challengeId: z.string(),
  challengeTitle: z.string(),
  role,
  reflection: z.string(),
  createdAt: z.string(),
  assessment: z.object({
    competencies: z.array(z.object({ competency, points: z.number(), max: z.number() })),
    total: z.number(),
    focus: z.array(z.string()),
  }),
}) satisfies z.ZodType<Session>;

export const sessionListSchema = z.object({ sessions: z.array(sessionSchema) });
