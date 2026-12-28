export type Competency = 'colaboracao' | 'comunicacao' | 'pensamento-critico';

export interface Indicator {
  id: string;
  competency: Competency;
  text: string;
  soloText: string;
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
    soloText: 'Melhorei a minha primeira ideia em vez de ficar com ela do jeito que veio.',
  },
  {
    id: 'col-incluir',
    competency: 'colaboracao',
    text: 'Chamei para a conversa quem estava falando pouco.',
    soloText: 'Pensei em quem seria afetado pela solução e incluí essas pessoas na proposta.',
  },
  {
    id: 'col-consenso',
    competency: 'colaboracao',
    text: 'Ajudei o grupo a sair do impasse e chegar a uma decisão.',
    soloText: 'Comparei as ideias e cheguei a uma decisão dentro do tempo.',
  },
  {
    id: 'col-papel',
    competency: 'colaboracao',
    text: 'Cumpri o papel que combinamos e ajudei os outros no deles.',
    soloText: 'Passei por todos os papéis: organizei, controlei o tempo, anotei e questionei.',
  },
  {
    id: 'com-clareza',
    competency: 'comunicacao',
    text: 'Falei com clareza e objetividade, sem tomar o tempo do grupo.',
    soloText: 'Expliquei em voz alta com clareza e objetividade, sem enrolar.',
  },
  {
    id: 'com-escuta',
    competency: 'comunicacao',
    text: 'Retomei a fala do colega antes de concordar ou discordar.',
    soloText: 'Ouvi a gravação e percebi onde a fala ficou confusa.',
  },
  {
    id: 'com-apresentar',
    competency: 'comunicacao',
    text: 'Ajudei a apresentar a decisão do grupo dentro do tempo.',
    soloText: 'Apresentei a proposta dentro do tempo, com solução, medida e primeiro passo.',
  },
  {
    id: 'pc-perguntas',
    competency: 'pensamento-critico',
    text: 'Fiz perguntas que mudaram ou aprofundaram a análise.',
    soloText: 'Fiz a mim perguntas que mudaram ou aprofundaram a análise.',
  },
  {
    id: 'pc-criterios',
    competency: 'pensamento-critico',
    text: 'Justifiquei as escolhas com critérios, não só com opinião.',
    soloText: 'Justifiquei as escolhas com critérios, não só com opinião.',
  },
  {
    id: 'pc-riscos',
    competency: 'pensamento-critico',
    text: 'Apontei riscos e alternativas para a solução do grupo.',
    soloText: 'Apontei riscos e alternativas para a minha solução.',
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
    return { competency, points: Math.round(points), max: competencyMax[competency] };
  });
  const lowest = Math.min(...indicators.map((indicator) => ratings[indicator.id] ?? 0));
  return {
    competencies,
    total: competencies.reduce((sum, score) => sum + score.points, 0),
    focus: indicators
      .filter((indicator) => (ratings[indicator.id] ?? 0) === lowest)
      .slice(0, 2)
      .map((indicator) => indicator.id),
  };
}
