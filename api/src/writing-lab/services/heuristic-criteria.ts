import { essayLimits, paragraphs, words } from '../domain/essay-stats';
import type {
  CriterionKey,
  CriterionLevel,
  CriterionReview,
  EssayReviewInput,
  Observation,
} from '../interfaces/essay-reviewer';
import { connectives, genericPhrases, stopwords } from './heuristic-vocabulary';

export function levelOf(problems: number): CriterionLevel {
  return problems === 0 ? 'forte' : problems <= 2 ? 'em_desenvolvimento' : 'atencao';
}

export function snippet(sentence: string): string {
  return words(sentence).slice(0, 12).join(' ');
}

export function criterion(key: CriterionKey, observations: Observation[]): CriterionReview {
  return { key, level: levelOf(observations.length), observations: observations.slice(0, 3) };
}

export function hasTerm(text: string, term: string): boolean {
  const escaped = term.replaceAll(/[.*+?^${}()|[\]\\]/gu, '\\$&');
  return new RegExp(`(^|[^\\p{L}])${escaped}($|[^\\p{L}])`, 'iu').test(text);
}

export function findSentence(all: string[], terms: string[]): string | undefined {
  return all.find((sentence) => terms.some((term) => sentence.toLowerCase().includes(term)));
}

export function normalized(value: string): string {
  return value
    .toLowerCase()
    .replaceAll(/[^\p{L}\p{N}\s]/gu, '')
    .replaceAll(/\s+/gu, ' ')
    .trim();
}

export function stem(word: string): string {
  return normalized(word).slice(0, 5);
}

export function grammar(all: string[]): CriterionReview {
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

export function cohesion(text: string, all: string[]): CriterionReview {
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

export function repeated(all: string[], text: string): Observation[] {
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

export function promptKeywords(input: EssayReviewInput): string[] {
  const all = words(`${input.promptTitle} ${input.promptText}`)
    .map((word) => normalized(word))
    .filter((word) => word.length >= 6 && !stopwords.has(word));
  return [...new Set(all.map(stem))];
}

export function coherence(input: EssayReviewInput, all: string[]): CriterionReview {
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

export function genericObservations(all: string[]): Observation[] {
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

export function thesis(text: string, all: string[]): CriterionReview {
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
