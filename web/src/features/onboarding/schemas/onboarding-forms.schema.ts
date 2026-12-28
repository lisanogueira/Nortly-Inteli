import { z } from 'zod';

const phonePattern = /^[1-9]{2}9\d{8}$/;

export function phoneDigits(value: string): string {
  return value.replace(/\D/g, '').slice(0, 11);
}

export function maskPhone(value: string): string {
  const digits = phoneDigits(value);
  if (digits.length === 0) return '';
  if (digits.length <= 2) return `(${digits}`;
  if (digits.length <= 7) return `(${digits.slice(0, 2)}) ${digits.slice(2)}`;
  return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`;
}

export const phoneSchema = z
  .string()
  .refine(
    (value) => phoneDigits(value) === '' || phonePattern.test(phoneDigits(value)),
    'Informe um celular com DDD, como (11) 91234-5678, ou deixe em branco.',
  );

export const nicknameFormSchema = z.object({
  nickname: z
    .string()
    .trim()
    .min(2, 'Diga como quer ser chamado(a).')
    .max(24, 'Use até 24 letras.'),
  phone: phoneSchema,
});

export const emailAccountFormSchema = z.object({
  email: z.email('Falta o final do e-mail, como @gmail.com.'),
  password: z.string().min(8, 'Use pelo menos 8 caracteres.'),
});

export type NicknameFormValues = z.infer<typeof nicknameFormSchema>;
export type EmailAccountFormValues = z.infer<typeof emailAccountFormSchema>;
