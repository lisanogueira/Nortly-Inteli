import { z } from 'zod';

export const loginFormSchema = z.object({
  email: z.email('Falta o final do e-mail, como @gmail.com.'),
  password: z.string().min(1, 'Digite sua senha.'),
});

export const forgotPasswordFormSchema = z.object({
  email: z.email('Falta o final do e-mail, como @gmail.com.'),
});

export const resetPasswordFormSchema = z
  .object({
    password: z.string().min(8, 'Use pelo menos 8 caracteres.'),
    confirm: z.string(),
  })
  .refine((values) => values.password === values.confirm, {
    message: 'As senhas não conferem.',
    path: ['confirm'],
  });

export type LoginFormValues = z.infer<typeof loginFormSchema>;
export type ForgotPasswordFormValues = z.infer<typeof forgotPasswordFormSchema>;
export type ResetPasswordFormValues = z.infer<typeof resetPasswordFormSchema>;
