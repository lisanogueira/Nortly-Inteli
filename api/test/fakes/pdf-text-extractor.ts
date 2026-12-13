import type { PdfTextExtractor } from '../../src/ai-tools/interfaces/pdf-text-extractor';

export class FakePdfTextExtractor implements PdfTextExtractor {
  readonly texts = new Map<string, string | null>();
  readonly extracted: Buffer[] = [];

  extract(pdf: Buffer): Promise<string | null> {
    this.extracted.push(pdf);
    const key = pdf.toString('latin1');
    return Promise.resolve(this.texts.has(key) ? (this.texts.get(key) ?? null) : key);
  }
}
