import { essayLimits, paragraphs, sentences, words } from '../domain/essay-stats';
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
  'mas',
  'depois',
  'quando',
  'porque',
  'pois',
  'enquanto',
  'embora',
  'apesar',
  'mesmo assim',
  'ainda assim',
  'já que',
  'ou seja',
  'por exemplo',
  'em seguida',
  'logo',
  'também',
  'primeiro',
  'a partir daí',
  'foi quando',
  'até que',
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

const stopwords = new Set([
  'aqui',
  'como',
  'para',
  'pela',
  'pelo',
  'sobre',
  'entre',
  'quando',
  'sua',
  'seu',
  'suas',
  'seus',
  'você',
  'vocês',
  'nós',
  'nossa',
  'nosso',
  'isso',
  'esse',
  'essa',
  'este',
  'esta',
  'qual',
  'quais',
  'conte',
  'conta',
  'experiência',
  'acreditamos',
  'inteli',
  'texto',
  'redação',
  'palavras',
  'pessoa',
  'pessoas',
  'alguma',
  'algum',
  'momento',
  'muito',
  'mais',
  'também',
  'outra',
  'outro',
  'onde',
  'porque',
  'depois',
  'ainda',
  'mesmo',
  'fazer',
  'teve',
  'tinha',
]);

const emptyAdjectives = ['incrível', 'muito legal', 'inovador', 'inovadora', 'extraordinário'];
const actionMarkers = [
  'criei',
  'decidi',
  'comecei',
  'juntei',
  'organizei',
  'construí',
  'fiz',
  'montei',
  'propus',
  'procurei',
  'resolvi',
  'tentei',
  'aprendi a',
  'passei a',
];
const turnMarkers = ['aprendi', 'percebi', 'entendi', 'hoje', 'descobri', 'mudou', 'virou'];
const conflictMarkers = [
  'não',
  'fracass',
  'reprov',
  'medo',
  'difícil',
  'problema',
  'perdi',
  'errei',
  'falhei',
  'dúvida',
];
const perspectiveMarkers = [
  'por outro lado',
  'ponto de vista',
  'outro lado',
  'discord',
  'faria diferente',
  'se fosse hoje',
  'hoje eu faria',
  'achava que',
  'pensava que',
  'mudei de ideia',
  'eu estava errad',
  'ouvi',
  'entendi o lado',
  'na visão de',
];
const numberWords =
  /\b(dois|duas|três|quatro|cinco|seis|sete|oito|nove|dez|onze|doze|quinze|vinte|trinta|quarenta|cinquenta|cem|mil|primeir[ao]|segund[ao]|terceir[ao]|metade|dobro)\b/iu;
const timeUnits = /\b(minutos?|horas?|dias?|semanas?|meses|mês|anos?|reais)\b/iu;
const referenceMarkers =
  /\b(filme|livro|série|documentário|música|canção|peça|assisti|li o|li a|personagem)\b/iu;
const firstPerson = /\b(eu|me|meu|minha|meus|minhas|mim|comigo)\b/iu;

function levelOf(problems: number): CriterionLevel {
  return problems === 0 ? 'forte' : problems <= 2 ? 'em_desenvolvimento' : 'atencao';
}

function snippet(sentence: string): string {
  return words(sentence).slice(0, 12).join(' ');
}

function criterion(key: CriterionKey, observations: Observation[]): CriterionReview {
  return { key, level: levelOf(observations.length), observations: observations.slice(0, 3) };
}

function hasTerm(text: string, term: string): boolean {
  const escaped = term.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'iu').test(text);
}

function findSentence(all: string[], terms: string[]): string | undefined {
  return all.find((sentence) => terms.some((term) => sentence.toLowerCase().includes(term)));
}

function normalized(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s]/gu, '')
    .replaceAll(/\s+/gu, ' ')
    .trim();
}

function stem(word: string): string {
  return normalized(word).slice(0, 5);
}

function grammar(all: string[]): CriterionReview {
  const observations: Observation[] = [];
  for (const sentence of all) {
    if (words(sentence).length > essayLimits.longSentence) {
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
  const used = connectives.filter((connective) => hasTerm(text, connective));
  const observations: Observation[] = [];
  const needed = Math.max(2, Math.round(words(text).length / 120));
  if (used.length < needed && all.length > 2) {
    const loose = all.slice(1).find((sentence) => !connectives.some((c) => hasTerm(sentence, c)));
    if (loose) {
      observations.push({
        quote: snippet(loose),
        comment: `O texto usa poucos conectivos diferentes (${String(used.length)}) para o tamanho dele, e algumas ideias ficam soltas.`,
        question: 'Que palavra mostraria a relação entre esta ideia e a anterior?',
      });
    }
  }
  return criterion('coesao', observations);
}

function repeated(all: string[], text: string): Observation[] {
  const seen = new Set<string>();
  const observations: Observation[] = [];
  for (const paragraph of paragraphs(text)) {
    const key = normalized(paragraph);
    if (words(paragraph).length >= 8 && seen.has(key)) {
      observations.push({
        quote: snippet(paragraph),
        comment: 'Este parágrafo aparece mais de uma vez no texto.',
        question: 'O que este trecho acrescenta na segunda vez? Dá para trocá-lo por um fato novo?',
      });
      return observations;
    }
    seen.add(key);
  }
  const sentenceSeen = new Set<string>();
  for (const sentence of all) {
    const key = normalized(sentence);
    if (words(sentence).length >= 6 && sentenceSeen.has(key)) {
      observations.push({
        quote: snippet(sentence),
        comment: 'Esta frase se repete no texto.',
        question: 'Você precisa dela duas vezes ou pode avançar a história?',
      });
      break;
    }
    sentenceSeen.add(key);
  }
  return observations;
}

function promptKeywords(input: EssayReviewInput): string[] {
  const all = words(`${input.promptTitle} ${input.promptText}`)
    .map((word) => normalized(word))
    .filter((word) => word.length >= 6 && !stopwords.has(word));
  return [...new Set(all.map(stem))];
}

function coherence(input: EssayReviewInput, all: string[]): CriterionReview {
  const observations = repeated(all, input.text);
  const keywords = promptKeywords(input);
  if (keywords.length >= 4 && all[0]) {
    const essayStems = new Set(words(input.text).map(stem));
    const hits = keywords.filter((keyword) => essayStems.has(keyword)).length;
    if (hits < 2) {
      observations.push({
        quote: snippet(all[0]),
        comment:
          'O texto quase não retoma as ideias do enunciado. A banca pode entender que ele foge do tema.',
        question: 'Que pergunta do enunciado este texto responde, e onde isso aparece?',
      });
    }
  }
  return criterion('coerencia', observations);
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
  const closing = paragraphs(text).slice(-2).join(' ');
  const observations = genericObservations(all);
  const count = words(text).length;
  if (count < essayLimits.minWords && all[0]) {
    observations.push({
      quote: snippet(all[0]),
      comment: `O texto tem ${String(count)} palavras, e o edital pede de ${String(essayLimits.minWords)} a ${String(essayLimits.maxWords)}. Com pouco espaço, a ideia central fica sem desenvolvimento.`,
      question: 'Que parte da história merece mais um parágrafo?',
    });
  }
  if (!/inteli/iu.test(closing) && all.at(-1)) {
    observations.push({
      quote: snippet(all.at(-1) ?? ''),
      comment: 'Os parágrafos finais não deixam claro como a sua história se conecta ao Inteli.',
      question: 'Qual é a ideia central que você quer que a banca lembre?',
    });
  }
  return criterion('tese', observations);
}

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
      question: 'Quem pensava diferente de você nessa história, e o que você aprendeu com essa pessoa?',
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
