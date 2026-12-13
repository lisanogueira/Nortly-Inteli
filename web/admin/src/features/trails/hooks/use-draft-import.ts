import { useState } from 'react';
import type { UseFormReturn } from 'react-hook-form';
import { importImpact, needsImportConfirmation, type ImportImpact } from '../domain/import-impact';
import { importTemplateJson } from '../domain/import-template';
import { parseImport, type ImportResult } from '../domain/parse-import';
import type { DraftDocument } from '../interfaces/draft.interface';

type Failure = Extract<ImportResult, { ok: false }> | null;

export function useDraftImport(
  form: UseFormReturn<DraftDocument>,
  careerId: string,
  careerHasRevision: boolean,
  onImported: () => void,
) {
  const [open, setOpen] = useState(false);
  const [text, setText] = useState('');
  const [failure, setFailure] = useState<Failure>(null);
  const [review, setReview] = useState<{ document: DraftDocument; impact: ImportImpact } | null>(
    null,
  );
  const close = () => {
    setOpen(false);
    setFailure(null);
    setReview(null);
  };
  const commit = (document: DraftDocument) => {
    form.reset(document, { keepDefaultValues: true });
    onImported();
    setText('');
    close();
  };
  return {
    open,
    text,
    failure,
    openDialog: () => {
      setOpen(true);
    },
    close,
    setText: (value: string) => {
      setText(value);
      setFailure(null);
    },
    loadFile: async (file: File) => {
      setText(await file.text());
      setFailure(null);
    },
    apply: () => {
      const result = parseImport(text);
      if (!result.ok) {
        setFailure(result);
        return;
      }
      if (careerHasRevision) {
        const impact = importImpact(form.getValues(), result.document);
        if (needsImportConfirmation(impact)) {
          setReview({ document: result.document, impact });
          return;
        }
      }
      commit(result.document);
    },
    review,
    cancelReview: () => {
      setReview(null);
    },
    confirmReview: () => {
      if (review) commit(review.document);
    },
    downloadTemplate: () => {
      const blob = new Blob([importTemplateJson], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = 'modelo-carreira.json';
      link.click();
      URL.revokeObjectURL(url);
    },
    downloadDraft: () => {
      const blob = new Blob([`${JSON.stringify(form.getValues(), null, 2)}\n`], {
        type: 'application/json',
      });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `carreira-${careerId}.json`;
      link.click();
      URL.revokeObjectURL(url);
    },
    useTemplate: () => {
      setText(importTemplateJson);
      setFailure(null);
    },
  };
}
