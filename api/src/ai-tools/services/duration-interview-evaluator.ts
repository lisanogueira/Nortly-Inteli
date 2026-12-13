import { Injectable } from '@nestjs/common';
import type { InterviewAnswer, InterviewEvaluator } from '../interfaces/interview-evaluator';
import type { Suggestion } from '../interfaces/suggestion';

const minAnsweredSeconds = 2;
const balancedRange = { min: 20, max: 80 };

function longestIndex(answers: InterviewAnswer[], questionIds: string[]): number {
  let longest = answers[0];
  for (const answer of answers) {
    if (!longest || answer.durationSeconds > longest.durationSeconds) longest = answer;
  }
  const index = longest ? questionIds.indexOf(longest.questionId) : 0;
  return Math.max(index, 0);
}

@Injectable()
export class DurationInterviewEvaluator implements InterviewEvaluator {
  evaluate(input: {
    questionIds: string[];
    answers: InterviewAnswer[];
  }): Promise<{ score: number; suggestions: Suggestion[] }> {
    const answered = input.answers.filter((answer) => answer.durationSeconds >= minAnsweredSeconds);
    const balanced = answered.filter(
      (answer) =>
        answer.durationSeconds >= balancedRange.min && answer.durationSeconds <= balancedRange.max,
    );
    const score = Math.min(96, 48 + answered.length * 4 + balanced.length * 4);
    const answeredIds = new Set(answered.map((answer) => answer.questionId));
    const suggestions: Suggestion[] = [
      {
        id: 'i-direct',
        priority: 'high',
        title: 'Comece pela resposta direta',
        body: `Na pergunta ${longestIndex(input.answers, input.questionIds) + 1} você explicou bem, mas demorou a chegar no ponto. Diga a ideia principal na primeira frase.`,
      },
      {
        id: 'i-example',
        priority: 'medium',
        title: 'Use um exemplo seu',
        body: 'Citar algo que você construiu deixa a resposta mais convincente.',
      },
    ];
    if (input.questionIds.some((id) => !answeredIds.has(id))) {
      suggestions.push({
        id: 'i-complete',
        priority: 'low',
        title: 'Responda todas as perguntas',
        body: 'Mesmo sem certeza, fale o que sabe. Mostrar raciocínio conta pontos.',
      });
    }
    return Promise.resolve({ score, suggestions });
  }
}
