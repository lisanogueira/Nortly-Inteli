import { existsSync, readdirSync } from 'node:fs';
import { join } from 'node:path';

export interface StructureViolation {
  file: string;
  message: string;
}

const sharedFolders = new Set(['common', 'config', 'database']);

const recipeFolders = new Set([
  'controllers',
  'use-cases',
  'entities',
  'interfaces',
  'repositories',
  'services',
  'dtos',
  'domain',
  'guards',
]);

function listDirectories(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort();
}

function listSourceFiles(directory: string): string[] {
  if (!existsSync(directory)) return [];
  return readdirSync(directory, { withFileTypes: true })
    .filter(
      (entry) => entry.isFile() && !entry.name.startsWith('.') && !entry.name.endsWith('.test.ts'),
    )
    .map((entry) => entry.name)
    .sort();
}

function checkModuleEntry(moduleName: string, moduleDir: string): StructureViolation[] {
  if (!existsSync(join(moduleDir, 'controllers'))) return [];
  return [`${moduleName}.module.ts`, 'index.ts']
    .filter((fileName) => !existsSync(join(moduleDir, fileName)))
    .map((fileName) => ({ file: moduleName, message: `falta ${fileName}` }));
}

function checkFolders(moduleName: string, moduleDir: string): StructureViolation[] {
  return listDirectories(moduleDir)
    .filter((folder) => !recipeFolders.has(folder))
    .map((folder) => ({
      file: `${moduleName}/${folder}`,
      message: 'pasta fora da receita do módulo',
    }));
}

function checkSuffix(
  moduleName: string,
  moduleDir: string,
  folder: string,
  suffixes: readonly string[],
  message: string,
): StructureViolation[] {
  return listSourceFiles(join(moduleDir, folder))
    .filter((fileName) => !suffixes.some((suffix) => fileName.endsWith(suffix)))
    .map((fileName) => ({ file: `${moduleName}/${folder}/${fileName}`, message }));
}

function checkUseCases(moduleName: string, moduleDir: string): StructureViolation[] {
  const directory = join(moduleDir, 'use-cases');
  return listSourceFiles(directory).flatMap((fileName) => {
    const file = `${moduleName}/use-cases/${fileName}`;
    const testName = fileName.replace(/(\.use-case)?\.ts$/, '.use-case.test.ts');
    const violations: StructureViolation[] = [];
    if (!fileName.endsWith('.use-case.ts')) {
      violations.push({ file, message: 'use-case deve terminar em .use-case.ts' });
    }
    if (!existsSync(join(directory, testName))) {
      violations.push({ file, message: `use-case sem teste (${testName})` });
    }
    return violations;
  });
}

export function findStructureViolations(srcRoot: string): StructureViolation[] {
  return listDirectories(srcRoot)
    .filter((moduleName) => !sharedFolders.has(moduleName))
    .flatMap((moduleName) => {
      const moduleDir = join(srcRoot, moduleName);
      return [
        ...checkSuffix(
          moduleName,
          moduleDir,
          'controllers',
          ['.controller.ts'],
          'controller deve terminar em .controller.ts',
        ),
        ...checkModuleEntry(moduleName, moduleDir),
        ...checkFolders(moduleName, moduleDir),
        ...checkSuffix(
          moduleName,
          moduleDir,
          'repositories',
          ['.repository.ts'],
          'repository deve terminar em .repository.ts',
        ),
        ...checkUseCases(moduleName, moduleDir),
      ];
    });
}
