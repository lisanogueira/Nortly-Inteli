import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch, type UseFormRegisterReturn } from 'react-hook-form';
import { useTranslation } from 'react-i18next';
import { formatNumber } from '@/shared/lib/format';
import type { ResumeAnalysisRequest } from '../interfaces/ai-tools.interface';
import {
  createResumeFormSchema,
  jobDescriptionMaxChars,
  type ResumeFormValues,
  type ResumeSourceMode,
} from '../schemas/resume-form.schema';
import { usePdfDrop, type PdfDropHandlers } from './use-pdf-drop';

export interface ResumeFormView {
  mode: ResumeSourceMode;
  canSubmit: boolean;
  setMode: (mode: ResumeSourceMode) => void;
  file: File | null;
  fileError: string | undefined;
  dropActive: boolean;
  dropHandlers: PdfDropHandlers;
  selectFile: (file: File | null) => void;
  textField: UseFormRegisterReturn<'text'>;
  textError: string | undefined;
  githubEnabled: boolean;
  setGithubEnabled: (enabled: boolean) => void;
  githubField: UseFormRegisterReturn<'github'>;
  githubError: string | undefined;
  linkedinEnabled: boolean;
  setLinkedinEnabled: (enabled: boolean) => void;
  linkedinFile: File | null;
  selectLinkedinFile: (file: File | null) => void;
  linkedinTextField: UseFormRegisterReturn<'linkedinText'>;
  linkedinError: string | undefined;
  jobDescriptionField: UseFormRegisterReturn<'jobDescription'>;
  jobDescriptionError: string | undefined;
  jobDescriptionLength: number;
}

const defaultValues: ResumeFormValues = {
  mode: 'pdf',
  file: null,
  text: '',
  githubEnabled: false,
  github: '',
  linkedinEnabled: false,
  linkedinFile: null,
  linkedinText: '',
  jobDescription: '',
};

export function toAnalysisRequest(values: ResumeFormValues): ResumeAnalysisRequest {
  const pdf = values.mode === 'pdf';
  return {
    file: pdf ? values.file : null,
    text: pdf ? null : values.text.trim(),
    github: values.githubEnabled ? values.github.trim() : null,
    linkedinFile: values.linkedinEnabled ? values.linkedinFile : null,
    linkedinText:
      values.linkedinEnabled && !values.linkedinFile ? values.linkedinText.trim() : null,
    jobDescription: values.jobDescription.trim() || null,
  };
}

export function useResumeForm() {
  const { t } = useTranslation('aiTools');
  const form = useForm<ResumeFormValues>({
    resolver: zodResolver(
      createResumeFormSchema({
        fileRequired: t('resume.errors.fileRequired'),
        fileType: t('resume.errors.fileType'),
        fileSize: t('resume.errors.fileSize'),
        textRequired: t('resume.errors.textRequired'),
        textShort: t('resume.errors.textShort'),
        githubRequired: t('resume.errors.githubRequired'),
        githubInvalid: t('resume.errors.githubInvalid'),
        linkedinRequired: t('resume.errors.linkedinRequired'),
        jobDescriptionLong: t('resume.errors.jobDescriptionLong', {
          max: formatNumber(jobDescriptionMaxChars),
        }),
      }),
    ),
    defaultValues,
  });
  const [mode, file, text, githubEnabled, linkedinEnabled, linkedinFile, jobDescription] = useWatch(
    {
      control: form.control,
      name: [
        'mode',
        'file',
        'text',
        'githubEnabled',
        'linkedinEnabled',
        'linkedinFile',
        'jobDescription',
      ],
    },
  );
  const validated = form.formState.isSubmitted;

  function selectFile(next: File | null) {
    form.setValue('file', next, { shouldValidate: next !== null || validated });
  }

  const drop = usePdfDrop(selectFile);
  const { errors } = form.formState;

  const view: ResumeFormView = {
    mode,
    canSubmit: mode === 'pdf' ? file !== null : text.trim().length > 0,
    setMode: (next) => {
      form.setValue('mode', next);
      form.clearErrors(['file', 'text']);
    },
    file,
    fileError: errors.file?.message,
    dropActive: drop.active,
    dropHandlers: drop.handlers,
    selectFile,
    textField: form.register('text'),
    textError: errors.text?.message,
    githubEnabled,
    setGithubEnabled: (enabled) => {
      form.setValue('githubEnabled', enabled);
      if (!enabled) form.clearErrors('github');
    },
    githubField: form.register('github'),
    githubError: errors.github?.message,
    linkedinEnabled,
    setLinkedinEnabled: (enabled) => {
      form.setValue('linkedinEnabled', enabled);
      if (!enabled) form.clearErrors('linkedinText');
    },
    linkedinFile,
    selectLinkedinFile: (next) => {
      form.setValue('linkedinFile', next, { shouldValidate: next !== null || validated });
    },
    linkedinTextField: form.register('linkedinText'),
    linkedinError: errors.linkedinText?.message,
    jobDescriptionField: form.register('jobDescription'),
    jobDescriptionError: errors.jobDescription?.message,
    jobDescriptionLength: jobDescription.trim().length,
  };

  return { form, view };
}
