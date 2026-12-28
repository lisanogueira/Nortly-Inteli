import type { BankQuestion } from './bank-types';
import { bankA } from './question-bank-a';
import { bankB } from './question-bank-b';
import { bankC } from './question-bank-c';
import { bankD } from './question-bank-d';

export const questionBank: BankQuestion[] = [...bankA, ...bankB, ...bankC, ...bankD];

const byId = new Map(questionBank.map((question) => [question.id, question]));

export function bankQuestion(id: string): BankQuestion {
  const question = byId.get(id);
  if (!question) throw new Error(`Unknown question ${id}`);
  return question;
}
