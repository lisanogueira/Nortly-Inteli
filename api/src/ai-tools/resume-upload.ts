import type { MultipartFile, Multipart } from '@fastify/multipart';
import type { FastifyRequest } from 'fastify';
import {
  AppError,
  PayloadTooLargeError,
  UnsupportedMediaTypeError,
  ValidationError,
} from '../common/app-error';
import { productRules } from '../config/product-rules';

export interface ResumeUpload {
  file: Buffer | null;
  text: string | null;
  github: string | null;
  linkedinFile: Buffer | null;
  linkedinText: string | null;
  jobDescription: string | null;
}

type FileField = 'file' | 'linkedinFile';
type TextField = 'text' | 'github' | 'linkedinText' | 'jobDescription';

const fileFields: readonly string[] = ['file', 'linkedinFile'] satisfies FileField[];
const textFields: readonly string[] = [
  'text',
  'github',
  'linkedinText',
  'jobDescription',
] satisfies TextField[];
const pdfSignature = Buffer.from('%PDF-', 'latin1');

function isFileField(name: string): name is FileField {
  return fileFields.includes(name);
}

function isTextField(name: string): name is TextField {
  return textFields.includes(name);
}

function hasCode(error: unknown, code: string): boolean {
  return error instanceof Error && 'code' in error && error.code === code;
}

function hasClientStatus(error: unknown): boolean {
  if (!(error instanceof Error) || !('statusCode' in error)) return false;
  return typeof error.statusCode === 'number' && error.statusCode >= 400 && error.statusCode < 500;
}

function unsupported(): UnsupportedMediaTypeError {
  return new UnsupportedMediaTypeError('unsupported_file', 'Send a PDF');
}

async function bufferOf(part: MultipartFile): Promise<Buffer> {
  try {
    return await part.toBuffer();
  } catch (error) {
    if (hasCode(error, 'FST_REQ_FILE_TOO_LARGE')) {
      throw new PayloadTooLargeError('file_too_large', 'File larger than 5 MB');
    }
    throw error;
  }
}

async function readPdf(part: MultipartFile): Promise<Buffer> {
  const declared =
    part.mimetype === 'application/pdf' || part.filename.toLowerCase().endsWith('.pdf');
  if (!declared) throw unsupported();
  const bytes = await bufferOf(part);
  if (!bytes.subarray(0, pdfSignature.length).equals(pdfSignature)) throw unsupported();
  return bytes;
}

function textOf(value: unknown): string | null {
  if (typeof value !== 'string') return null;
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : null;
}

function exceedsJobDescription(value: string | null): boolean {
  return value !== null && value.length > productRules.aiJobDescriptionMaxChars;
}

async function collect(parts: AsyncIterable<Multipart>, upload: ResumeUpload): Promise<void> {
  for await (const part of parts) {
    if (part.type === 'file') {
      if (isFileField(part.fieldname)) upload[part.fieldname] = await readPdf(part);
      else await bufferOf(part);
    } else if (isTextField(part.fieldname)) {
      if (part.valueTruncated) {
        throw new PayloadTooLargeError(
          'text_too_large',
          `Text larger than ${productRules.aiTextMaxChars} characters`,
        );
      }
      const value = textOf(part.value);
      if (part.fieldname === 'jobDescription' && exceedsJobDescription(value)) {
        throw new ValidationError([
          {
            message: `Job description longer than ${productRules.aiJobDescriptionMaxChars} characters`,
          },
        ]);
      }
      upload[part.fieldname] = value;
    }
  }
}

export async function readResumeUpload(request: FastifyRequest): Promise<ResumeUpload> {
  if (!request.isMultipart()) {
    throw new ValidationError([{ message: 'Expected a multipart/form-data body' }]);
  }
  const upload: ResumeUpload = {
    file: null,
    text: null,
    github: null,
    linkedinFile: null,
    linkedinText: null,
    jobDescription: null,
  };
  try {
    await collect(request.parts(), upload);
  } catch (error) {
    if (error instanceof AppError || hasClientStatus(error)) throw error;
    throw new ValidationError([{ message: 'Malformed multipart body' }]);
  }
  return upload;
}
