import { catalogPtBr } from './catalog-pt-br';
import { draftPtBr } from './draft-pt-br';
import { editorPtBr } from './editor-pt-br';
import { failuresPtBr } from './failures-pt-br';
import { publicationPtBr } from './publication-pt-br';
import { proposalsPtBr } from './proposals-pt-br';

export const trailsPtBr = {
  ...proposalsPtBr,
  ...catalogPtBr,
  ...editorPtBr,
  ...draftPtBr,
  ...publicationPtBr,
  ...failuresPtBr,
} as const;
