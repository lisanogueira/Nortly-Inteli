import { sentences, words } from '../domain/essay-stats';
import type {
  CriterionKey,
  CriterionReview,
  EssayReview,
  EssayReviewer,
  EssayReviewInput,
  Observation,
  StructureReview,
} from '../interfaces/essay-reviewer';
import {
  snippet,
  criterion,
  findSentence,
  grammar,
  cohesion,
  coherence,
  thesis,
} from './heuristic-criteria';
import {
  emptyAdjectives,
  actionMarkers,
  turnMarkers,
  conflictMarkers,
  perspectiveMarkers,
  numberWords,
  timeUnits,
  referenceMarkers,
  firstPerson,
} from './heuristic-vocabulary';

function isConcrete(sentence: string): boolean {
  const properName = words(sentence)
    .slice(1)
    .some((word) => /^[A-ZÀ-Ú][a-zà-ú]{2,}/u.test(word));
  return (
    /\d|["“”]/u.test(sentence) ||
    numberWords.test(sentence) ||
    timeUnits.test(sentence) ||
    properName
  );
}

function referenceObservation(all: string[]): Observation | null {
  const index = all.findIndex((sentence) => referenceMarkers.test(sentence));
  if (index === -1) return null;
  const sentence = all[index] ?? '';
  const nearby = [sentence, all[index + 1] ?? ''].join(' ');
  const withoutTitle = nearby.replaceAll(/["“”][^"“”]*["“”]/gu, '');
  if (firstPerson.test(withoutTitle)) return null;
  return {
    quote: snippet(sentence),
    comment:
      'Você trouxe uma referência cultural, mas o texto não mostra o que ela tem a ver com a sua experiência.',
    question: 'O que essa referência fez você pensar ou fazer de diferente?',
  };
}

function evidence(text: string, all: string[]): CriterionReview {
  const concrete = all.filter(isConcrete);
  const observations: Observation[] = [];
  const adjective = findSentence(all, emptyAdjectives);
  if (adjective) {
    observations.push({
      quote: snippet(adjective),
      comment: 'O adjetivo afirma uma qualidade que o texto ainda não mostrou.',
      question: 'Que resultado, número ou cena provaria isso?',
    });
  }
  const needed = words(text).length >= 300 ? 2 : 1;
  const plain = all.find((sentence) => !isConcrete(sentence));
  if (concrete.length < needed && plain) {
    observations.push({
      quote: snippet(plain),
      comment: 'O texto traz poucos detalhes concretos, como números, nomes, lugares ou falas.',
      question: 'Que detalhe concreto deixaria esta parte mais verdadeira?',
    });
  }
  const reference = referenceObservation(all);
  if (reference) observations.push(reference);
  return criterion('evidencias', observations);
}

function perspectives(all: string[]): CriterionReview {
  const found = findSentence(all, perspectiveMarkers);
  const closing = all.at(-2) ?? all.at(-1);
  if (found || !closing || all.length < 6) return criterion('perspectivas', []);
  return criterion('perspectivas', [
    {
      quote: snippet(closing),
      comment:
        'A história mostra só o seu ponto de vista. A banca valoriza quando você considera outro lado ou reconhece o que faria diferente.',
      question:
        'Quem pensava diferente de você nessa história, e o que você aprendeu com essa pessoa?',
    },
  ]);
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

const missingMove: Record<StructureReview['move'], { comment: string; question: string }> = {
  gancho: {
    comment: 'A primeira frase é longa e demora a prender a atenção.',
    question: 'Qual cena ou fala da sua história poderia abrir o texto em uma frase curta?',
  },
  conflito: {
    comment: 'Não aparece um momento de dificuldade ou dúvida na história.',
    question: 'O que deu errado ou quase deu errado antes de dar certo?',
  },
  acao: {
    comment: 'O texto conta o que aconteceu, mas não mostra uma decisão ou ação sua.',
    question: 'O que exatamente você fez nesse momento?',
  },
  virada: {
    comment: 'A segunda metade não mostra o que mudou em você depois da experiência.',
    question: 'O que você entende hoje que não entendia antes?',
  },
};

function storytelling(all: string[], structure: StructureReview[]): CriterionReview {
  const anchor = all[0];
  const observations: Observation[] = anchor
    ? structure
        .filter((move) => !move.present)
        .map((move) => ({ quote: snippet(anchor), ...missingMove[move.move] }))
    : [];
  return criterion('storytelling', observations);
}

const stepOrder: CriterionKey[] = [
  'coerencia',
  'tese',
  'storytelling',
  'evidencias',
  'perspectivas',
  'coesao',
  'gramatica',
];

function nextSteps(criteria: CriterionReview[]): string[] {
  const questions = stepOrder
    .map((key) => criteria.find((item) => item.key === key)?.observations[0]?.question)
    .filter((question): question is string => question !== undefined);
  const unique = [...new Set(questions)];
  return unique.length > 0
    ? unique.slice(0, 3)
    : ['Peça para alguém ler e contar, com as próprias palavras, o que você quis dizer.'];
}

export class HeuristicEssayReviewer implements EssayReviewer {
  readonly modelId = 'heuristic-v2';

  review(input: EssayReviewInput): Promise<EssayReview> {
    const all = sentences(input.text);
    const structure = structureOf(all);
    const criteria = [
      grammar(all),
      cohesion(input.text, all),
      coherence(input, all),
      thesis(input.text, all),
      evidence(input.text, all),
      perspectives(all),
      storytelling(all, structure),
    ];
    return Promise.resolve({
      summary:
        'Revisão automática por regras: ela procura sinais no texto (tamanho, repetição, ligação com o tema, detalhes concretos), mas não entende a história como uma pessoa. Use como checklist, não como avaliação.',
      criteria,
      structure,
      nextSteps: nextSteps(criteria),
    });
  }
}
