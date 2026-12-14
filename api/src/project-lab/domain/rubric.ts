export type Competency = 'colaboracao' | 'comunicacao' | 'pensamento-critico';

export interface Indicator {
  id: string;
  competency: Competency;
  text: string;
}

export const competencyMax: Record<Competency, number> = {
  colaboracao: 40,
  comunicacao: 30,
  'pensamento-critico': 30,
};

export const indicators: Indicator[] = [
  {
    id: 'col-construir',
    competency: 'colaboracao',
    text: 'Construí em cima das ideias dos colegas, em vez de só defender a minha.',
  },
  {
    id: 'col-incluir',
    competency: 'colaboracao',
    text: 'Chamei para a conversa quem estava falando pouco.',
  },
  {
    id: 'col-consenso',
    competency: 'colaboracao',
    text: 'Ajudei o grupo a sair do impasse e chegar a uma decisão.',
  },
  {
    id: 'col-papel',
    competency: 'colaboracao',
    text: 'Cumpri o papel que combinamos e ajudei os outros no deles.',
  },
  {
    id: 'com-clareza',
    competency: 'comunicacao',
    text: 'Falei com clareza e objetividade, sem tomar o tempo do grupo.',
  },
  {
    id: 'com-escuta',
    competency: 'comunicacao',
    text: 'Retomei a fala do colega antes de concordar ou discordar.',
  },
  {
    id: 'com-apresentar',
    competency: 'comunicacao',
    text: 'Ajudei a apresentar a decisão do grupo dentro do tempo.',
  },
  {
    id: 'pc-perguntas',
    competency: 'pensamento-critico',
    text: 'Fiz perguntas que mudaram ou aprofundaram a análise.',
  },
  {
    id: 'pc-criterios',
    competency: 'pensamento-critico',
    text: 'Justifiquei as escolhas com critérios, não só com opinião.',
  },
  {
    id: 'pc-riscos',
    competency: 'pensamento-critico',
    text: 'Apontei riscos e alternativas para a solução do grupo.',
  },
];

export const ratingMax = 3;

export interface CompetencyScore {
  competency: Competency;
  points: number;
  max: number;
}

export interface SelfAssessment {
  competencies: CompetencyScore[];
  total: number;
  focus: string[];
}

export function assess(ratings: Record<string, number>): SelfAssessment {
  const competencies = (Object.keys(competencyMax) as Competency[]).map((competency) => {
    const own = indicators.filter((indicator) => indicator.competency === competency);
    const share = competencyMax[competency] / own.length;
    const points = own.reduce(
      (sum, indicator) => sum + ((ratings[indicator.id] ?? 0) / ratingMax) * share,
      0,
    );
    return { competency, points: Math.round(points * 10) / 10, max: competencyMax[competency] };
  });
  const lowest = Math.min(...indicators.map((indicator) => ratings[indicator.id] ?? 0));
  return {
    competencies,
    total: Math.round(competencies.reduce((sum, score) => sum + score.points, 0) * 10) / 10,
    focus: indicators
      .filter((indicator) => (ratings[indicator.id] ?? 0) === lowest)
      .slice(0, 2)
      .map((indicator) => indicator.id),
  };
}
