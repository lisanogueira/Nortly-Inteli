import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join } from 'node:path';
import { findStructureViolations } from './structure-rules';

let root: string;

function createFiles(files: string[]): void {
  for (const file of files) {
    const fullPath = join(root, file);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, '');
  }
}

function messages(): string[] {
  return findStructureViolations(root).map(
    (violation) => `${violation.file}: ${violation.message}`,
  );
}

beforeEach(() => {
  root = mkdtempSync(join(tmpdir(), 'api-structure-'));
});

afterEach(() => {
  rmSync(root, { recursive: true, force: true });
});

describe('findStructureViolations', () => {
  it('accepts a complete module', () => {
    createFiles([
      'auth/auth.module.ts',
      'auth/index.ts',
      'auth/cookies.ts',
      'auth/cookies.test.ts',
      'auth/auth.int.test.ts',
      'auth/controllers/auth.controller.ts',
      'auth/use-cases/login.use-case.ts',
      'auth/use-cases/login.use-case.test.ts',
      'auth/interfaces/user.repository.ts',
      'auth/repositories/prisma-user.repository.ts',
      'auth/services/jose-token-signer.ts',
      'auth/guards/auth.guard.ts',
      'auth/dtos/login.dto.ts',
      'auth/domain/password-policy.ts',
      'auth/entities/session.ts',
    ]);
    expect(messages()).toEqual([]);
  });

  it('ignores the shared folders', () => {
    createFiles(['common/anything/x.ts', 'config/env.ts', 'database/schema/public/users.ts']);
    expect(messages()).toEqual([]);
  });

  it('requires the module file and index when the module has controllers', () => {
    createFiles(['health/controllers/health.controller.ts']);
    expect(messages()).toEqual(['health: falta health.module.ts', 'health: falta index.ts']);
  });

  it('requires the use-case suffix and a sibling test', () => {
    createFiles(['auth/use-cases/login.ts', 'auth/use-cases/logout.use-case.ts']);
    expect(messages()).toEqual([
      'auth/use-cases/login.ts: use-case deve terminar em .use-case.ts',
      'auth/use-cases/login.ts: use-case sem teste (login.use-case.test.ts)',
      'auth/use-cases/logout.use-case.ts: use-case sem teste (logout.use-case.test.ts)',
    ]);
  });

  it('requires the controller and repository suffixes', () => {
    createFiles(['auth/controllers/auth.ts', 'auth/repositories/users.ts']);
    expect(messages()).toEqual([
      'auth/controllers/auth.ts: controller deve terminar em .controller.ts',
      'auth: falta auth.module.ts',
      'auth: falta index.ts',
      'auth/repositories/users.ts: repository deve terminar em .repository.ts',
    ]);
  });

  it('rejects folders outside the recipe', () => {
    createFiles(['auth/helpers/x.ts']);
    expect(messages()).toEqual(['auth/helpers: pasta fora da receita do módulo']);
  });
});
