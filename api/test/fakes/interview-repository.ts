import type {
  InterviewRepository,
  InterviewSessionRecord,
} from '../../src/ai-tools/interfaces/interview.repository';
import type { Suggestion } from '../../src/ai-tools/interfaces/suggestion';

export class FakeInterviewRepository implements InterviewRepository {
  readonly sessions: InterviewSessionRecord[] = [];
  readonly questions = new Map<string, { id: string; prompt: string }[]>();

  questionsFor(_tx: unknown, careerId: string, limit: number) {
    return Promise.resolve((this.questions.get(careerId) ?? []).slice(0, limit));
  }

  deletePending(_tx: unknown, userId: string): Promise<void> {
    this.removeWhere((session) => session.userId === userId && session.completedAt === null);
    return Promise.resolve();
  }

  create(
    _tx: unknown,
    session: Pick<InterviewSessionRecord, 'id' | 'userId' | 'questionIds' | 'startedAt'>,
  ): Promise<void> {
    this.sessions.push({ ...session, completedAt: null, score: null, suggestions: null });
    return Promise.resolve();
  }

  findPending(_tx: unknown, userId: string, id: string): Promise<InterviewSessionRecord | null> {
    const found = this.sessions.find(
      (session) => session.id === id && session.userId === userId && session.completedAt === null,
    );
    return Promise.resolve(found ? { ...found } : null);
  }

  complete(
    _tx: unknown,
    userId: string,
    id: string,
    result: { score: number; suggestions: Suggestion[]; at: Date },
  ): Promise<boolean> {
    const found = this.sessions.find(
      (session) => session.id === id && session.userId === userId && session.completedAt === null,
    );
    if (!found) return Promise.resolve(false);
    found.completedAt = result.at;
    found.score = result.score;
    found.suggestions = result.suggestions;
    return Promise.resolve(true);
  }

  deletePendingById(_tx: unknown, userId: string, id: string): Promise<void> {
    this.removeWhere(
      (session) => session.id === id && session.userId === userId && session.completedAt === null,
    );
    return Promise.resolve();
  }

  countCompleted(_tx: unknown, userId: string): Promise<number> {
    return Promise.resolve(
      this.sessions.filter((session) => session.userId === userId && session.completedAt !== null)
        .length,
    );
  }

  deleteAll(_tx: unknown, userId: string): Promise<void> {
    this.removeWhere((session) => session.userId === userId);
    return Promise.resolve();
  }

  private removeWhere(predicate: (session: InterviewSessionRecord) => boolean): void {
    const kept = this.sessions.filter((session) => !predicate(session));
    this.sessions.splice(0, this.sessions.length, ...kept);
  }
}
