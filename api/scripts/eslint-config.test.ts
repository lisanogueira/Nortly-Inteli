import { mkdirSync, readdirSync, rmdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { ESLint } from 'eslint';

const apiRoot = join(__dirname, '..');
const databaseFixtures = [
  'src/database/zz-fixture.service.ts',
  'src/database/seed-zz-fixture.ts',
  'src/database/zz-fixture-driver.ts',
  'src/database/zz-fixture-module.ts',
];

const reexport = 'export const value = 1;\n';

const fixtures: Record<string, string> = {
  'src/zz-beta/index.ts': reexport,
  'src/zz-beta/repositories/beta.repository.ts': reexport,
  'src/zz-alpha/cookies.ts': reexport,
  'src/zz-alpha/repositories/alpha.repository.ts': reexport,
  'src/database/zz-fixture.service.ts': reexport,
  'src/zz-alpha/controllers/repository.controller.ts':
    "import { value } from '../repositories/alpha.repository';\n\nexport const result = value;\n",
  'src/zz-alpha/use-cases/internals.use-case.ts':
    "import { value } from '../../zz-beta/repositories/beta.repository';\n\nexport const result = value;\n",
  'src/zz-alpha/use-cases/index-import.use-case.ts':
    "import { value } from '../../zz-beta';\n\nexport const result = value;\n",
  'src/zz-alpha/use-cases/database.use-case.ts':
    "import { value } from '../../database/zz-fixture.service';\n\nexport const result = value;\n",
  'src/zz-alpha/controllers/cookies.controller.ts':
    "import { value } from '../cookies';\n\nexport const result = value;\n",
  'src/zz-beta/controllers/foreign-root.controller.ts':
    "import { value } from '../../zz-alpha/cookies';\n\nexport const result = value;\n",
  'src/zz-alpha/root-helper.ts':
    "import { value } from '../zz-beta';\n\nexport const result = value;\n",
  'src/zz-alpha/root-internals.ts':
    "import { value } from '../zz-beta/repositories/beta.repository';\n\nexport const result = value;\n",
  'src/zz-alpha/domain/commented.ts': '// note\nexport const result = 1;\n',
  'src/zz-alpha/repositories/driver.repository.ts':
    "import { Pool } from 'pg';\n\nexport const result = Pool;\n",
  'src/database/zz-fixture-driver.ts':
    "import { Pool } from 'pg';\n\nexport const result = Pool;\n",
  'src/database/zz-fixture-module.ts':
    "import { value } from '../zz-alpha/repositories/alpha.repository';\n\nexport const result = value;\n",
  'src/zz-alpha/domain/nest.ts':
    "import { Injectable } from '@nestjs/common';\n\nexport const result = Injectable;\n",
  'src/zz-alpha/domain/BadName.ts': 'export const result = 1;\n',
  'src/database/seed-zz-fixture.ts':
    "import { value } from '../zz-alpha/repositories/alpha.repository';\n\nexport const result = value;\n",
  'src/zz-alpha/use-cases/generated-client.use-case.ts':
    "import type { Prisma } from '../../database/generated/prisma/client';\n\nexport type Result = Prisma.TransactionClient;\n",
  'src/zz-alpha/use-cases/subpath.use-case.ts':
    "import { Pool } from 'pg/lib/pool';\n\nexport const result = Pool;\n",
  'src/zz-alpha/use-cases/prisma-subpath.use-case.ts':
    "import { Decimal } from '@prisma/client/runtime/client';\n\nexport const result = Decimal;\n",
  'src/zz-alpha/use-cases/tx-access.use-case.ts':
    "import type { Tx } from '../../database/tx';\n\nexport function wipe(tx: Tx): Promise<unknown> {\n  return tx.user.deleteMany();\n}\n",
  'src/zz-alpha/repositories/tx-access.repository.ts':
    "import type { Tx } from '../../database/tx';\n\nexport function wipe(tx: Tx): Promise<unknown> {\n  return tx.user.deleteMany();\n}\n",
  'src/zz-alpha/interfaces/generated-client.repository.ts':
    "import type { Prisma } from '../../database/generated/prisma/client';\n\nexport type Result = Prisma.TransactionClient;\n",
  'src/zz-alpha/repositories/generated-client.repository.ts':
    "import type { Prisma } from '../../database/generated/prisma/client';\n\nexport type Result = Prisma.TransactionClient;\n",
};

let results: Map<string, ESLint.LintResult>;

function ruleIds(file: string): string[] {
  const result = results.get(join(apiRoot, file));
  if (!result) throw new Error(`ESLint returned no result for ${file}`);
  return result.messages.map((message) => message.ruleId ?? message.message);
}

function removeFixtures(): void {
  for (const folder of ['src/zz-alpha', 'src/zz-beta']) {
    rmSync(join(apiRoot, folder), { recursive: true, force: true });
  }
  for (const file of databaseFixtures) rmSync(join(apiRoot, file), { force: true });
  const databaseDir = join(apiRoot, 'src/database');
  try {
    if (readdirSync(databaseDir).length === 0) rmdirSync(databaseDir);
  } catch {
    return;
  }
}

beforeAll(async () => {
  removeFixtures();
  for (const [file, content] of Object.entries(fixtures)) {
    const fullPath = join(apiRoot, file);
    mkdirSync(dirname(fullPath), { recursive: true });
    writeFileSync(fullPath, content);
  }
  const eslint = new ESLint({ cwd: apiRoot });
  const lintResults = await eslint.lintFiles(Object.keys(fixtures));
  results = new Map(lintResults.map((result) => [result.filePath, result]));
}, 120_000);

afterAll(removeFixtures);

it('lints every fixture', () => {
  expect([...results.keys()].sort()).toEqual(
    Object.keys(fixtures)
      .map((file) => join(apiRoot, file))
      .sort(),
  );
});

describe('module boundaries', () => {
  it('controller does not import a repository', () => {
    expect(ruleIds('src/zz-alpha/controllers/repository.controller.ts')).toContain(
      'boundaries/dependencies',
    );
  });

  it('use-case does not reach into another module internals', () => {
    expect(ruleIds('src/zz-alpha/use-cases/internals.use-case.ts')).toContain(
      'boundaries/dependencies',
    );
  });

  it('use-case imports another module through its index', () => {
    expect(ruleIds('src/zz-alpha/use-cases/index-import.use-case.ts')).toEqual([]);
  });

  it('use-case opens transactions through src/database', () => {
    expect(ruleIds('src/zz-alpha/use-cases/database.use-case.ts')).toEqual([]);
  });

  it('controller uses a module-root helper of its own module', () => {
    expect(ruleIds('src/zz-alpha/controllers/cookies.controller.ts')).toEqual([]);
  });

  it('module-root helper imports another module through its index', () => {
    expect(ruleIds('src/zz-alpha/root-helper.ts')).toEqual([]);
  });

  it('module-root helper does not reach into another module internals', () => {
    expect(ruleIds('src/zz-alpha/root-internals.ts')).toContain('boundaries/dependencies');
  });

  it('src/database does not reach into a module', () => {
    expect(ruleIds('src/database/zz-fixture-module.ts')).toContain('boundaries/dependencies');
  });

  it('the dev seed wires repositories of any module', () => {
    expect(ruleIds('src/database/seed-zz-fixture.ts')).toEqual([]);
  });

  it('module-root helper of another module stays private', () => {
    expect(ruleIds('src/zz-beta/controllers/foreign-root.controller.ts')).toContain(
      'boundaries/dependencies',
    );
  });
});

describe('code rules', () => {
  it('comments are errors', () => {
    expect(ruleIds('src/zz-alpha/domain/commented.ts')).toContain('local/no-comments');
  });

  it('the postgres driver stays in src/database', () => {
    expect(ruleIds('src/zz-alpha/repositories/driver.repository.ts')).toContain(
      'no-restricted-imports',
    );
    expect(ruleIds('src/database/zz-fixture-driver.ts')).toEqual([]);
  });

  it('blocks the generated Prisma client outside database and repositories', () => {
    expect(ruleIds('src/zz-alpha/use-cases/generated-client.use-case.ts')).toContain(
      'no-restricted-imports',
    );
  });

  it('blocks the generated Prisma client in interfaces', () => {
    expect(ruleIds('src/zz-alpha/interfaces/generated-client.repository.ts')).toContain(
      'no-restricted-imports',
    );
  });

  it('blocks package subpaths of the database drivers', () => {
    expect(ruleIds('src/zz-alpha/use-cases/subpath.use-case.ts')).toContain(
      'no-restricted-imports',
    );
    expect(ruleIds('src/zz-alpha/use-cases/prisma-subpath.use-case.ts')).toContain(
      'no-restricted-imports',
    );
  });

  it('forbids use-cases from querying through the transaction client', () => {
    expect(ruleIds('src/zz-alpha/use-cases/tx-access.use-case.ts')).toContain(
      'no-restricted-syntax',
    );
    expect(ruleIds('src/zz-alpha/repositories/tx-access.repository.ts')).not.toContain(
      'no-restricted-syntax',
    );
  });

  it('allows the generated Prisma client in repositories', () => {
    expect(ruleIds('src/zz-alpha/repositories/generated-client.repository.ts')).not.toContain(
      'no-restricted-imports',
    );
  });

  it('domain does not depend on Nest', () => {
    expect(ruleIds('src/zz-alpha/domain/nest.ts')).toContain('no-restricted-imports');
  });

  it('file names are kebab-case', () => {
    expect(ruleIds('src/zz-alpha/domain/BadName.ts')).toContain(
      'check-file/filename-naming-convention',
    );
  });
});
