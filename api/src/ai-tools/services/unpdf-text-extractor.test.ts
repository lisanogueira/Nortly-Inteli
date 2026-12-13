import { pdfWithText } from '../../../test/pdf';
import { UnpdfTextExtractor } from './unpdf-text-extractor';

it('extracts the text of a pdf', async () => {
  const text = await new UnpdfTextExtractor().extract(pdfWithText('Experiencia em projetos'));
  expect(text).toContain('Experiencia');
});

it('returns null for a corrupted pdf', async () => {
  expect(await new UnpdfTextExtractor().extract(Buffer.from('%PDF-1.4 lixo'))).toBeNull();
});
