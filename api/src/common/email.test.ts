import { normalizeEmail } from './email';

it('trims and lowercases an email', () => {
  expect(normalizeEmail('  Ana.Souza@ACME.Agency ')).toBe('ana.souza@acme.agency');
});

it('keeps an already normalised email', () => {
  expect(normalizeEmail('ana@acme.agency')).toBe('ana@acme.agency');
});
