import { atsChecks } from './ats-checks';

function words(count: number): string {
  return Array.from({ length: count }, () => 'palavra').join(' ');
}

const completeResume = [
  'ana@exemplo.com (11) 98765-4321',
  'Experiência Projetos Habilidades',
  words(300),
].join('\n');

function byId(text: string, id: string) {
  return atsChecks(text).find((check) => check.id === id);
}

it('passes a complete resume', () => {
  expect(atsChecks(completeResume).every((check) => check.ok)).toBe(true);
});

it('flags a missing email and phone', () => {
  const text = `Experiência Projetos Habilidades ${words(300)}`;
  expect(byId(text, 'email')?.ok).toBe(false);
  expect(byId(text, 'phone')?.ok).toBe(false);
});

it('recognizes sections without accents', () => {
  const text = `EXPERIÊNCIA\nFormação\nProjetos\n${words(300)}`;
  expect(byId(text, 'sections')?.ok).toBe(true);
});

it('flags a section count below three', () => {
  expect(byId(`Experiência Projetos ${words(300)}`, 'sections')?.ok).toBe(false);
});

it('flags a resume under 150 words', () => {
  expect(byId(words(149), 'length')?.ok).toBe(false);
  expect(byId(words(150), 'length')?.ok).toBe(true);
});

it('flags a resume over 1200 words', () => {
  expect(byId(words(1201), 'length')?.ok).toBe(false);
  expect(byId(words(1200), 'length')?.ok).toBe(true);
});

it('accepts a phone with country code', () => {
  expect(byId('Contato +55 11 98765-4321', 'phone')?.ok).toBe(true);
});

it('always returns the four checks in order', () => {
  expect(atsChecks('').map((check) => check.id)).toEqual(['email', 'phone', 'sections', 'length']);
});
