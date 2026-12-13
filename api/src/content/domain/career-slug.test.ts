import { careerSlug } from './career-slug';

it.each([
  ['Eixo Prova', 'eixo-prova'],
  ['Ciência de Dados', 'ciencia-de-dados'],
  ['  UX / UI  Design ', 'ux-ui-design'],
  ['Segurança da Informação!', 'seguranca-da-informacao'],
  ['***', ''],
])('turns %s into %s', (name, slug) => {
  expect(careerSlug(name)).toBe(slug);
});
