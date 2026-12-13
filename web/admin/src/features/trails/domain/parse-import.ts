import { importDocumentSchema } from '../schemas/import.schema';
import type { DraftDocument } from '../interfaces/draft.interface';

const maxErrors = 8;

export type ImportResult =
  | { ok: true; document: DraftDocument }
  | { ok: false; reason: 'empty' | 'invalid_json' | 'invalid_shape'; paths: string[] };

export function parseImport(text: string): ImportResult {
  if (text.trim() === '') return { ok: false, reason: 'empty', paths: [] };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { ok: false, reason: 'invalid_json', paths: [] };
  }
  const parsed = importDocumentSchema.safeParse(raw);
  if (parsed.success) return { ok: true, document: parsed.data };
  const paths = parsed.error.issues
    .slice(0, maxErrors)
    .map((item) => (item.path.length > 0 ? item.path.join('.') : '(raiz)'));
  return { ok: false, reason: 'invalid_shape', paths };
}
