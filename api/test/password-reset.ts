import { hashToken, newId, newToken } from '../src/common/ids';
import { DatabaseService } from '../src/database/database.service';
import type { TestApp } from './app';

export interface IssueResetTokenOptions {
  expiresAt?: Date;
  usedAt?: Date;
}

export async function issueResetToken(
  testApp: TestApp,
  userId: string,
  options: IssueResetTokenOptions = {},
): Promise<string> {
  const raw = newToken();
  await testApp.app.get(DatabaseService).transaction((tx) =>
    tx.passwordResetToken.create({
      data: {
        id: newId(),
        userId,
        tokenHash: hashToken(raw),
        expiresAt: options.expiresAt ?? new Date(Date.now() + 3_600_000),
        usedAt: options.usedAt ?? null,
      },
    }),
  );
  return raw;
}
