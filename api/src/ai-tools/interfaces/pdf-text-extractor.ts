export interface PdfTextExtractor {
  extract(pdf: Buffer): Promise<string | null>;
}

export const PDF_TEXT_EXTRACTOR = Symbol('PDF_TEXT_EXTRACTOR');
