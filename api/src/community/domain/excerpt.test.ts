import { excerpt } from './excerpt';

it('trims short text', () => {
  expect(excerpt('  abc  ', 80)).toBe('abc');
});

it('cuts long text and adds an ellipsis', () => {
  expect(excerpt('a'.repeat(81), 80)).toBe(`${'a'.repeat(80)}…`);
});

it('keeps text that is exactly at the limit', () => {
  expect(excerpt('a'.repeat(80), 80)).toBe('a'.repeat(80));
});
