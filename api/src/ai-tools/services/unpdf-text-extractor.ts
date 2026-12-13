import { Injectable } from '@nestjs/common';
import { extractText, getDocumentProxy } from 'unpdf';
import type { PdfTextExtractor } from '../interfaces/pdf-text-extractor';

@Injectable()
export class UnpdfTextExtractor implements PdfTextExtractor {
  async extract(pdf: Buffer): Promise<string | null> {
    try {
      const document = await getDocumentProxy(new Uint8Array(pdf), { verbosity: 0 });
      try {
        return (await extractText(document, { mergePages: true })).text;
      } finally {
        await document.loadingTask.destroy();
      }
    } catch {
      return null;
    }
  }
}
