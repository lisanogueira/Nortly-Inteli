import { isId } from '../../common/ids';
import { initialRevisionId } from './initial-revision';

it('matches the id the revisions migration generates', () => {
  expect(initialRevisionId('back-end')).toBe('2e256960bdf18416fd4a1537e1');
});

it('is a valid id and differs per career', () => {
  expect(isId(initialRevisionId('eixo-perfil'))).toBe(true);
  expect(initialRevisionId('eixo-perfil')).not.toBe(initialRevisionId('eixo-projeto'));
});
