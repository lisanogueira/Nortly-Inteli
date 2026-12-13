import { Injectable } from '@nestjs/common';
import type {
  ResumeAnalyzer,
  ResumeFeedback,
  ResumeInput,
  ResumeSuggestion,
} from '../interfaces/resume-analyzer';

const heuristicVerdict = 'Análise de desenvolvimento (heurística).';
const sectionNames = ['experiencia', 'projetos', 'formacao', 'habilidades'];
const numberPattern = /\d+(?:[.,]\d+)?\s*%?/g;

const keywordsSuggestion: ResumeSuggestion = {
  id: 's-keywords',
  priority: 'high',
  title: 'Faltam palavras-chave da vaga',
  body: 'Inclua termos como “API REST” e “Node.js”, que aparecem em quase todas as vagas de Back-end.',
  quote: null,
  rewrite: null,
};

const numbersSuggestion: ResumeSuggestion = {
  id: 's-numbers',
  priority: 'medium',
  title: 'Resultados sem números',
  body: 'Troque “melhorei o sistema” por quanto melhorou, mesmo que seja uma estimativa.',
  quote: null,
  rewrite: null,
};

const orderSuggestion: ResumeSuggestion = {
  id: 's-order',
  priority: 'low',
  title: 'Ordem das seções',
  body: 'Coloque “Projetos” antes de “Cursos”. Quem lê quer ver o que você construiu primeiro.',
  quote: null,
  rewrite: null,
};

function normalize(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{Diacritic}/gu, '')
    .toLowerCase();
}

@Injectable()
export class HeuristicResumeAnalyzer implements ResumeAnalyzer {
  readonly modelId = 'heuristic';

  analyze(input: ResumeInput): Promise<ResumeFeedback> {
    const text = normalize(`${input.resumeText}\n${input.linkedinText ?? ''}`);
    const sections = sectionNames.filter((name) => text.includes(name)).length;
    const numbers = text.match(numberPattern)?.length ?? 0;
    const extras = [input.github, input.linkedinText].filter((value) => value !== null).length;
    const score = Math.min(95, 50 + sections * 8 + (numbers >= 2 ? 6 : 0) + extras * 4);
    const suggestions = [
      ...(sections < 3 ? [keywordsSuggestion] : []),
      ...(numbers < 2 ? [numbersSuggestion] : []),
      orderSuggestion,
    ].map((suggestion) => ({ ...suggestion }));
    return Promise.resolve({
      score,
      verdict: heuristicVerdict,
      suggestions,
      gaps: [],
      jobMatch: null,
    });
  }
}
