import { z } from 'zod';

export const resumeMaxBytes = 5 * 1024 * 1024;
export const resumeMinTextLength = 40;
export const jobDescriptionMaxChars = 10_000;

export type ResumeSourceMode = 'pdf' | 'text';

export interface ResumeFormMessages {
  fileRequired: string;
  fileType: string;
  fileSize: string;
  textRequired: string;
  textShort: string;
  githubRequired: string;
  githubInvalid: string;
  linkedinRequired: string;
  jobDescriptionLong: string;
}

export function isPdf(file: File): boolean {
  return file.type === 'application/pdf' || file.name.toLowerCase().endsWith('.pdf');
}

function pdfIssue(file: File, messages: ResumeFormMessages): string | null {
  if (!isPdf(file)) return messages.fileType;
  if (file.size > resumeMaxBytes) return messages.fileSize;
  return null;
}

const githubPattern = /^(https?:\/\/)?(www\.)?(github\.com\/)?[A-Za-z0-9-]{1,39}\/?$/;

export function createResumeFormSchema(messages: ResumeFormMessages) {
  return z
    .object({
      mode: z.enum(['pdf', 'text']),
      file: z.instanceof(File).nullable(),
      text: z.string(),
      githubEnabled: z.boolean(),
      github: z.string(),
      linkedinEnabled: z.boolean(),
      linkedinFile: z.instanceof(File).nullable(),
      linkedinText: z.string(),
      jobDescription: z.string(),
    })
    .superRefine((values, context) => {
      if (values.mode === 'pdf') {
        const issue = values.file ? pdfIssue(values.file, messages) : messages.fileRequired;
        if (issue) context.addIssue({ code: 'custom', path: ['file'], message: issue });
      } else {
        const length = values.text.trim().length;
        if (length < resumeMinTextLength) {
          const message = length === 0 ? messages.textRequired : messages.textShort;
          context.addIssue({ code: 'custom', path: ['text'], message });
        }
      }
      if (values.jobDescription.trim().length > jobDescriptionMaxChars) {
        context.addIssue({
          code: 'custom',
          path: ['jobDescription'],
          message: messages.jobDescriptionLong,
        });
      }
      if (values.githubEnabled) {
        const github = values.github.trim();
        if (!github || !githubPattern.test(github)) {
          const message = github ? messages.githubInvalid : messages.githubRequired;
          context.addIssue({ code: 'custom', path: ['github'], message });
        }
      }
      if (values.linkedinEnabled) {
        const issue = values.linkedinFile
          ? pdfIssue(values.linkedinFile, messages)
          : values.linkedinText.trim()
            ? null
            : messages.linkedinRequired;
        if (issue) context.addIssue({ code: 'custom', path: ['linkedinText'], message: issue });
      }
    });
}

export type ResumeFormValues = z.infer<ReturnType<typeof createResumeFormSchema>>;
