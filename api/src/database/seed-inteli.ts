import type { SeedMaterial, SeedResources, SeedStage, SeedTask } from './seed-content-types';
import { autoconhecimentoTasks, fitCulturalTasks } from './seed-inteli-perfil';
import { redacaoTasks, storytellingTasks } from './seed-inteli-perfil-b';
import {
  colaboracaoTasks,
  comunicacaoTasks,
  liderancaTasks,
  pensamentoCriticoTasks,
} from './seed-inteli-projeto';
import { aritmeticaTasks, funcoesTasks } from './seed-inteli-prova-a';
import { combinatoriaTasks, sequenciasTasks } from './seed-inteli-prova-b';
import { geometriaTasks, trigonometriaTasks } from './seed-inteli-prova-c';

const khan = 'https://pt.khanacademy.org/math';
const editalUrl =
  'https://web.inteli.edu.br/hubfs/Gradua%C3%A7%C3%A3o/2027_Edital_Processo_Seletivo_Gradua%C3%A7%C3%A3o_Inteli.pdf';

export const inteliTasks: Record<string, SeedTask[]> = {
  'aritmetica-e-logica': aritmeticaTasks,
  'funcoes-e-modelagem': funcoesTasks,
  'combinatoria-e-probabilidade': combinatoriaTasks,
  'sequencias-conjuntos-e-algebra': sequenciasTasks,
  geometria: geometriaTasks,
  'trigonometria-matrizes-e-vetores': trigonometriaTasks,
  autoconhecimento: autoconhecimentoTasks,
  'fit-cultural': fitCulturalTasks,
  storytelling: storytellingTasks,
  'redacao-e-extracurriculares': redacaoTasks,
  'comunicacao-em-grupo': comunicacaoTasks,
  colaboracao: colaboracaoTasks,
  lideranca: liderancaTasks,
  'pensamento-critico': pensamentoCriticoTasks,
};

function material(
  id: string,
  title: string,
  kind: SeedMaterial['kind'],
  durationMinutes: number,
  source: string,
  url: string,
): SeedMaterial {
  return { id, title, kind, durationMinutes, source, price: 'free', affiliate: false, url };
}

const stageMaterials: Record<string, SeedMaterial[]> = {
  'aritmetica-e-logica': [
    material(
      'khan-porcentagem',
      'Porcentagens',
      'course',
      120,
      'Khan Academy',
      `${khan}/pre-algebra`,
    ),
  ],
  'funcoes-e-modelagem': [
    material('khan-funcoes', 'Funções', 'course', 240, 'Khan Academy', `${khan}/algebra`),
  ],
  'combinatoria-e-probabilidade': [
    material(
      'khan-probabilidade',
      'Probabilidade e análise combinatória',
      'course',
      240,
      'Khan Academy',
      `${khan}/precalculus/x9e81a4f98389efdf:prob-comb`,
    ),
  ],
  'sequencias-conjuntos-e-algebra': [
    material('khan-algebra-2', 'Álgebra II', 'course', 300, 'Khan Academy', `${khan}/algebra2`),
  ],
  geometria: [
    material('khan-geometria', 'Geometria', 'course', 300, 'Khan Academy', `${khan}/geometry`),
  ],
  'trigonometria-matrizes-e-vetores': [
    material(
      'khan-trigonometria',
      'Trigonometria',
      'course',
      240,
      'Khan Academy',
      `${khan}/trigonometry`,
    ),
  ],
};

const perfilMaterials = [
  material(
    'site-inteli',
    'Site oficial do Inteli',
    'article',
    20,
    'Inteli',
    'https://www.inteli.edu.br/',
  ),
  material(
    'documentario-inteli',
    'Documentário do Inteli',
    'video',
    30,
    'YouTube',
    'https://www.youtube.com/watch?v=w2TeFrvDn34',
  ),
];

const editalMaterial = material(
  'edital-2027',
  'Edital do processo seletivo 2027',
  'article',
  40,
  'Inteli',
  editalUrl,
);

function materialsOf(stage: SeedStage): SeedMaterial[] {
  const own = stageMaterials[stage.id] ?? perfilMaterials;
  return [...own, editalMaterial].map((item) => ({ ...item, id: `${stage.id}-${item.id}` }));
}

export function inteliResources(stage: SeedStage): SeedResources {
  const materials = materialsOf(stage);
  return {
    materials,
    certifications: [],
    recommendation: {
      materialTitle: materials[0]?.title ?? editalMaterial.title,
      quote: 'Faça as questões antes de ver a resolução. O erro é o melhor professor.',
    },
  };
}
