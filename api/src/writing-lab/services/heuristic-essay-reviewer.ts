import { paragraphs, sentences, words } from '../domain/essay-stats';
import type {
  CriterionKey,
  CriterionLevel,
  CriterionReview,
  EssayReview,
  EssayReviewer,
  EssayReviewInput,
  Observation,
  StructureReview,
} from '../interfaces/essay-reviewer';

const connectives = [
  'porém',
  'no entanto',
  'além disso',
  'por isso',
  'portanto',
  'assim',
  'então',
  'contudo',
  'afinal',
  'desde então',
  'foi assim',
  'por fim',
];

const genericPhrases = [
  'desde pequeno',
  'desde pequena',
  'sempre gostei',
  'faculdade inovadora',
  'mundo da tecnologia',
  'sonho de infância',
  'cada vez mais presente',
];

const emptyAdjectives = ['incrível', 'muito legal', 'inovador', 'inovadora', 'extraordinário'];
const actionMarkers = ['criei', 'decidi', 'comecei', 'juntei', 'organizei', 'construí', 'fiz'];
const turnMarkers = ['aprendi', 'percebi', 'entendi', 'hoje', 'descobri'];
const conflictMarkers = ['não', 'fracass', 'reprov', 'medo', 'difícil', 'problema'];

function levelOf(problems: number): CriterionLevel {
  return problems === 0 ? 'forte' : problems <= 2 ? 'em_desenvolvimento' : 'atencao';
}

function snippet(sentence: string): string {
  return words(sentence).slice(0, 12).join(' ');
}

function criterion(key: CriterionKey, observations: Observation[]): CriterionReview {
  return { key, level: levelOf(observations.length), observations: observations.slice(0, 3) };
}

function findSentence(all: string[], terms: string[]): string | undefined {
  return all.find((sentence) => terms.some((term) => sentence.toLowerCase().includes(term)));
}

function grammar(all: string[]): CriterionReview {
  const observations: Observation[] = [];
  for (const sentence of all) {
    if (words(sentence).length > 40) {
      observations.push({
        quote: snippet(sentence),
        comment: 'Esta frase passa de 40 palavras e fica difícil de acompanhar.',
        question: 'Onde você poderia dividir esta frase em duas?',
      });
    }
    if (/^[a-zà-ú]/u.test(sentence)) {
      observations.push({
        quote: snippet(sentence),
        comment: 'A frase começa com letra minúscula.',
        question: 'O início desta frase segue as regras de pontuação?',
      });
    }
  }
  return criterion('gramatica', observations);
}

function cohesion(text: string, all: string[]): CriterionReview {
  const lower = text.toLowerCase();
  const used = connectives.filter((connective) => lower.includes(connective));
  const observations: Observation[] = [];
  if (used.length < 2 && all[1]) {
    observations.push({
      quote: snippet(all[1]),
      comment: 'Quase não há conectivos ligando as ideias, e os trechos parecem soltos.',
      question: 'Que palavra mostraria a relação entre esta ideia e a anterior?',
    });
  }
  return criterion('coesao', observations);
}

function genericObservations(all: string[]): Observation[] {
  const observations: Observation[] = [];
  for (const phrase of genericPhrases) {
    const sentence = findSentence(all, [phrase]);
    if (!sentence) continue;
    observations.push({
      quote: phrase,
      comment: 'Esta expressão aparece em muitas redações e diz pouco sobre você.',
      question: 'Que fato da sua vida mostraria isso sem precisar dizer?',
    });
  }
  return observations;
}

function thesis(text: string, all: string[]): CriterionReview {
  const closing = paragraphs(text).at(-1) ?? '';
  const observations = genericObservations(all);
  if (!/inteli/iu.test(closing) && all.at(-1)) {
    observations.push({
      quote: snippet(all.at(-1) ?? ''),
      comment: 'O fechamento não deixa claro como a sua história se conecta ao Inteli.',
      question: 'Qual é a ideia central que você quer que a banca lembre?',
    });
  }
  return criterion('tese', observations);
}

function evidence(all: string[]): CriterionReview {
  const concrete = all.filter((sentence) => /\d|["“]/u.test(sentence));
  const observations: Observation[] = [];
  const adjective = findSentence(all, emptyAdjectives);
  if (adjective) {
    observations.push({
      quote: snippet(adjective),
      comment: 'O adjetivo afirma uma qualidade que o texto ainda não mostrou.',
      question: 'Que resultado, número ou cena provaria isso?',
    });
  }
  if (concrete.length === 0 && all[0]) {
    observations.push({
      quote: snippet(all[0]),
      comment: 'O texto não traz números, nomes ou falas que sustentem a história.',
      question: 'Que detalhe concreto deixaria esta parte mais verdadeira?',
    });
  }
  return criterion('evidencias', observations);
}

function structureOf(all: string[]): StructureReview[] {
  const first = all[0] ?? '';
  const quoteOf = (sentence: string | undefined): string | null =>
    sentence ? snippet(sentence) : null;
  const conflict = findSentence(all, conflictMarkers);
  const action = findSentence(all, actionMarkers);
  const turn = findSentence(all.slice(Math.floor(all.length / 2)), turnMarkers);
  return [
    { move: 'gancho', present: words(first).length <= 25, quote: quoteOf(first) },
    { move: 'conflito', present: conflict !== undefined, quote: quoteOf(conflict) },
    { move: 'acao', present: action !== undefined, quote: quoteOf(action) },
    { move: 'virada', present: turn !== undefined, quote: quoteOf(turn) },
  ];
}

function storytelling(structure: StructureReview[]): CriterionReview {
  const missing = structure.filter((move) => !move.present).length;
  return { key: 'storytelling', level: levelOf(missing), observations: [] };
}

export class HeuristicEssayReviewer implements EssayReviewer {
  readonly modelId = 'heuristic-v1';

  review(input: EssayReviewInput): Promise<EssayReview> {
    const all = sentences(input.text);
    const structure = structureOf(all);
    const criteria = [
      grammar(all),
      cohesion(input.text, all),
      thesis(input.text, all),
      evidence(all),
      storytelling(structure),
    ];
    const missing = structure.filter((move) => !move.present).map((move) => move.move);
    return Promise.resolve({
      summary:
        'Revisão automática básica: ela aponta sinais no texto, mas não substitui a leitura de uma pessoa nem prevê a nota oficial.',
      criteria,
      structure,
      nextSteps: [
        ...missing.map(
          (move) => `Onde está o momento de ${move.replace('acao', 'ação')} na sua história?`,
        ),
        'Releia o texto em voz alta e marque onde você perdeu o fôlego.',
      ].slice(0, 3),
    });
  }
}
