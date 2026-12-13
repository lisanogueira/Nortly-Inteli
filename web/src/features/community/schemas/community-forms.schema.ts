import { z } from 'zod';
import { careerIdSchema, postTagSchema } from './post.schema';

export const maxPostLength = 1000;

export const postFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Escreva sua conversa antes de publicar.')
    .max(maxPostLength, 'Use até 1.000 caracteres.'),
  tag: postTagSchema,
});

export const replyFormSchema = z.object({
  text: z
    .string()
    .trim()
    .min(1, 'Escreva sua resposta antes de enviar.')
    .max(maxPostLength, 'Use até 1.000 caracteres.'),
});

export const reportFormSchema = z.object({
  reason: z.enum(['spam', 'offensive', 'misinformation', 'inappropriate', 'other'], {
    error: 'Escolha um motivo para enviar a denúncia.',
  }),
});

export const roomFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(3, 'Dê um nome com pelo menos 3 letras.')
    .max(60, 'Use até 60 caracteres.'),
  careerId: careerIdSchema,
  day: z.enum(['today', 'tomorrow']),
  time: z.string().regex(/^\d{2}:\d{2}$/, 'Escolha um horário, como 19:30.'),
  focusMinutes: z.union([z.literal(25), z.literal(50)]),
});

export type PostFormValues = z.infer<typeof postFormSchema>;
export type ReplyFormValues = z.infer<typeof replyFormSchema>;
export type ReportFormValues = z.infer<typeof reportFormSchema>;
export type RoomFormValues = z.infer<typeof roomFormSchema>;
