import { http } from '@/shared/lib/http';
import type { AnswerCheck, QuizAnswer, QuizResult, TaskDetail } from '../interfaces/task.interface';
import { answerCheckSchema, quizResultSchema, taskDetailSchema } from '../schemas/task.schema';

export const taskService = {
  async get(taskId: string): Promise<TaskDetail> {
    const { data } = await http.get<unknown>(`/tasks/${taskId}`);
    return taskDetailSchema.parse(data);
  },
  async check(taskId: string, answer: QuizAnswer): Promise<AnswerCheck> {
    const { data } = await http.post<unknown>(`/tasks/${taskId}/answers`, answer);
    return answerCheckSchema.parse(data);
  },
  async complete(taskId: string, answers: QuizAnswer[]): Promise<QuizResult> {
    const { data } = await http.post<unknown>(`/tasks/${taskId}/complete`, { answers });
    return quizResultSchema.parse(data);
  },
};
