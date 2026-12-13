export const areas = [
  'aritmetica',
  'algebra',
  'combinatoria',
  'conjuntos',
  'estatistica',
  'funcoes',
  'funcoes-elementares',
  'geometria-analitica',
  'geometria-espacial',
  'geometria-plana',
  'matrizes',
  'probabilidade',
  'raciocinio-logico',
  'sequencias',
  'sistemas-lineares',
  'trigonometria',
  'vetores',
] as const;

export type Area = (typeof areas)[number];

export type Difficulty = 1 | 2 | 3;

export interface BankQuestion {
  id: string;
  area: Area;
  difficulty: Difficulty;
  prompt: string;
  options: string[];
  correctIndex: number;
  explanation: string;
}

export function bq(
  id: string,
  area: Area,
  difficulty: Difficulty,
  prompt: string,
  options: string[],
  correctIndex: number,
  explanation: string,
): BankQuestion {
  return { id, area, difficulty, prompt, options, correctIndex, explanation };
}
