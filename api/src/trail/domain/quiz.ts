export interface QuizQuestionFact {
  id: string;
  options: readonly { id: string }[];
  correctOptionId: string;
}

export interface QuizAnswerFact {
  questionId: string;
  optionId: string;
}

export interface QuizScore {
  correctCount: number;
  total: number;
}

export function gradeQuiz(
  questions: readonly QuizQuestionFact[],
  answers: readonly QuizAnswerFact[],
): QuizScore | null {
  if (answers.length !== questions.length) return null;
  const answered = new Set<string>();
  let correctCount = 0;
  for (const answer of answers) {
    const question = questions.find((candidate) => candidate.id === answer.questionId);
    if (!question || answered.has(question.id)) return null;
    if (!question.options.some((option) => option.id === answer.optionId)) return null;
    answered.add(question.id);
    if (answer.optionId === question.correctOptionId) correctCount += 1;
  }
  return { correctCount, total: questions.length };
}
