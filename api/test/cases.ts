import { DatabaseService } from '../src/database/database.service';
import {
  ModerationCases,
  type CaseReason,
  type CaseRecord,
  type CaseTarget,
} from '../src/moderation';
import type { TestApp } from './app';

export interface OpenCaseOptions {
  target: CaseTarget;
  authorId: string | null;
  reason?: CaseReason;
  excerpt?: string | null;
  authorName?: string | null;
  context?: string | null;
  at?: Date;
}

export function openCaseFor(testApp: TestApp, options: OpenCaseOptions): Promise<CaseRecord> {
  return testApp.app.get(DatabaseService).transaction((tx) =>
    testApp.app.get(ModerationCases).open(
      tx,
      {
        target: options.target,
        authorId: options.authorId,
        reason: options.reason ?? 'spam',
        evidence: {
          excerpt: options.excerpt === undefined ? 'Texto denunciado' : options.excerpt,
          createdAt: '2026-10-26T10:00:00.000Z',
          authorName: options.authorName === undefined ? 'Autora' : options.authorName,
          context: options.context ?? null,
        },
      },
      options.at ?? new Date(),
    ),
  );
}

export function backdateCase(
  testApp: TestApp,
  caseId: string,
  dates: { openedAt?: Date; dueAt?: Date; resolvedAt?: Date },
): Promise<unknown> {
  return testApp.app
    .get(DatabaseService)
    .transaction((tx) => tx.moderationCase.update({ where: { id: caseId }, data: dates }));
}
