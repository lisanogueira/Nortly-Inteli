import { allowedTags } from './post-tags';

it('allows published careers plus the fixed tags', () => {
  const tags = allowedTags(['eixo-prova', 'eixo-perfil']);
  expect(tags.has('eixo-perfil')).toBe(true);
  expect(tags.has('duvida')).toBe(true);
  expect(tags.has('conquista')).toBe(true);
  expect(tags.has('simulado-adaptativo')).toBe(false);
});
