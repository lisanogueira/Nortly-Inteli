import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import type { ElementDescriptor } from 'eslint-plugin-boundaries';
import { createConfig } from 'eslint-plugin-boundaries/config';
import checkFile from 'eslint-plugin-check-file';
import importX from 'eslint-plugin-import-x';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { noComments } from './eslint-rules/no-comments';

const testFiles = ['**/*.test.ts', 'test/**'];

const sameModule = '{{ from.element.captured.module }}';

function moduleElement(type: string, folder: string): ElementDescriptor {
  return { type, pattern: `src/*/${folder}`, capture: ['module'] };
}

function sameModuleTypes(...types: string[]) {
  return types.map((type) => ({ element: { type, captured: { module: sameModule } } }));
}

function elementTypes(...types: string[]) {
  return types.map((type) => ({ element: { type } }));
}

const moduleEntryFiles = ['module-file', 'module-index'];

const otherModuleIndex = {
  element: { type: 'module' },
  file: { categories: 'module-index' },
};

const sameModuleRoot = {
  element: { type: 'module', captured: { module: sameModule } },
  file: { categories: 'module-root' },
};
const crossCutting = elementTypes('common', 'config');

const databaseOnlyMessage = 'Driver e client do Prisma só em src/database/.';

const databaseOnly = [
  { name: 'pg', message: databaseOnlyMessage },
  { name: '@prisma/adapter-pg', message: databaseOnlyMessage },
  { name: '@prisma/client', message: databaseOnlyMessage },
];

const driverSubpathPattern = {
  group: ['@prisma/*', 'pg/*'],
  message: databaseOnlyMessage,
};

const generatedClientPatterns = [
  driverSubpathPattern,
  {
    group: ['**/database/generated/**'],
    message: 'Client gerado do Prisma só em src/database/ e repositories/.',
  },
];

const nestCommon = {
  name: '@nestjs/common',
  message: 'interfaces/, entities/, domain/ e dtos/ não dependem do Nest.',
};

export default defineConfig([
  globalIgnores(['dist', 'coverage', '.vitest', 'src/database/generated', 'prisma/migrations']),
  {
    files: ['**/*.{ts,mts}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      globals: globals.node,
      parserOptions: {
        projectService: true,
        tsconfigRootDir: __dirname,
      },
    },
    plugins: { local: { rules: { 'no-comments': noComments } }, 'import-x': importX },
    settings: {
      'import/resolver': { typescript: { project: './tsconfig.json' } },
      'import-x/extensions': ['.ts'],
      'import-x/resolver-next': [createTypeScriptImportResolver({ project: './tsconfig.json' })],
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      '@typescript-eslint/no-extraneous-class': ['error', { allowWithDecorator: true }],
      'local/no-comments': 'error',
      'import-x/order': [
        'error',
        {
          groups: ['builtin', 'external', 'internal', 'parent', 'sibling', 'index'],
          'newlines-between': 'never',
          alphabetize: { order: 'asc', caseInsensitive: true },
        },
      ],
      'import-x/no-cycle': 'error',
      'import-x/no-duplicates': ['error', { 'prefer-inline': true }],
    },
  },
  {
    files: ['src/**/*.ts'],
    plugins: { 'check-file': checkFile },
    rules: {
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'check-file/filename-naming-convention': [
        'error',
        { 'src/**/*.ts': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', { 'src/**/': 'KEBAB_CASE' }],
      'no-restricted-imports': [
        'error',
        { paths: databaseOnly, patterns: generatedClientPatterns },
      ],
    },
  },
  createConfig({
    files: ['src/**/*.ts', 'test/**/*.ts'],
    settings: {
      'boundaries/include': ['src/**/*.ts', 'test/**/*.ts'],
      'boundaries/elements': [
        { type: 'common', pattern: 'src/common', stopMatching: true },
        { type: 'config', pattern: 'src/config', stopMatching: true },
        { type: 'database', pattern: 'src/database', stopMatching: true },
        { type: 'test', pattern: 'test', stopMatching: true },
        moduleElement('module-controller', 'controllers'),
        moduleElement('module-use-case', 'use-cases'),
        moduleElement('module-repository', 'repositories'),
        moduleElement('module-service', 'services'),
        moduleElement('module-interface', 'interfaces'),
        moduleElement('module-entity', 'entities'),
        moduleElement('module-dto', 'dtos'),
        moduleElement('module-domain', 'domain'),
        moduleElement('module-guard', 'guards'),
        { type: 'module', pattern: 'src/*', capture: ['module'] },
        { type: 'app', pattern: 'src' },
      ],
      'boundaries/files': [
        {
          category: 'seed',
          pattern: ['src/database/seed.ts', 'src/database/seed-*.ts'],
          stopMatching: true,
        },
        { category: 'module-file', pattern: 'src/*/*.module.ts', stopMatching: true },
        { category: 'module-index', pattern: 'src/*/index.ts', stopMatching: true },
        { category: 'module-root', pattern: 'src/*/*.ts' },
      ],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            {
              from: { element: { type: 'app' } },
              allow: { to: [{ element: { type: '*' } }] },
            },
            {
              from: { element: { type: 'test' } },
              allow: { to: [{ element: { type: '*' } }] },
            },
            {
              from: { element: { type: 'database' }, file: { categories: 'seed' } },
              allow: { to: [{ element: { type: '*' } }] },
            },
            {
              from: { element: { type: 'common' } },
              allow: { to: crossCutting },
            },
            {
              from: { element: { type: 'config' } },
              allow: { to: elementTypes('config') },
            },
            {
              from: { element: { type: 'database' } },
              allow: { to: [...elementTypes('database'), ...crossCutting] },
            },
            {
              from: { element: { type: 'module-controller' } },
              allow: {
                to: [
                  ...sameModuleTypes('module-use-case', 'module-dto'),
                  sameModuleRoot,
                  otherModuleIndex,
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module-use-case' } },
              allow: {
                to: [
                  ...sameModuleTypes(
                    'module-interface',
                    'module-entity',
                    'module-dto',
                    'module-domain',
                  ),
                  sameModuleRoot,
                  otherModuleIndex,
                  ...elementTypes('database'),
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module-repository' } },
              allow: {
                to: [
                  ...sameModuleTypes('module-interface', 'module-entity'),
                  ...elementTypes('database'),
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module-service' } },
              allow: {
                to: [...sameModuleTypes('module-interface', 'module-domain'), ...crossCutting],
              },
            },
            {
              from: { element: { type: 'module-guard' } },
              allow: {
                to: [
                  ...sameModuleTypes('module-interface'),
                  sameModuleRoot,
                  otherModuleIndex,
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module-interface' } },
              allow: {
                to: [
                  ...sameModuleTypes('module-interface', 'module-entity'),
                  ...elementTypes('database'),
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module-entity' } },
              allow: {
                to: [...sameModuleTypes('module-entity', 'module-domain'), ...crossCutting],
              },
            },
            {
              from: { element: { type: 'module-dto' } },
              allow: { to: [...sameModuleTypes('module-dto'), ...crossCutting] },
            },
            {
              from: { element: { type: 'module-domain' } },
              allow: { to: [...sameModuleTypes('module-domain'), ...crossCutting] },
            },
            {
              from: {
                element: { type: 'module' },
                file: { categories: 'module-root' },
              },
              allow: {
                to: [
                  ...sameModuleTypes('module-interface', 'module-domain'),
                  sameModuleRoot,
                  otherModuleIndex,
                  ...elementTypes('database'),
                  ...crossCutting,
                ],
              },
            },
            {
              from: { element: { type: 'module' }, file: { categories: moduleEntryFiles } },
              allow: {
                to: [
                  ...sameModuleTypes(
                    'module',
                    'module-controller',
                    'module-use-case',
                    'module-repository',
                    'module-service',
                    'module-interface',
                    'module-entity',
                    'module-dto',
                    'module-domain',
                    'module-guard',
                  ),
                  otherModuleIndex,
                  ...elementTypes('database'),
                  ...crossCutting,
                ],
              },
            },
          ],
        },
      ],
    },
  }),
  {
    files: [
      'src/*/interfaces/**/*.ts',
      'src/*/entities/**/*.ts',
      'src/*/domain/**/*.ts',
      'src/*/dtos/**/*.ts',
    ],
    rules: {
      'no-restricted-imports': [
        'error',
        { paths: [...databaseOnly, nestCommon], patterns: generatedClientPatterns },
      ],
    },
  },
  {
    files: ['src/*/repositories/**/*.ts'],
    rules: {
      'no-restricted-imports': ['error', { paths: databaseOnly, patterns: [driverSubpathPattern] }],
    },
  },
  {
    files: ['src/*/use-cases/**/*.ts'],
    ignores: ['**/*.test.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "MemberExpression[object.name='tx']",
          message: 'Use-case não consulta pelo tx: repasse o tx a um repositório.',
        },
      ],
    },
  },
  {
    files: ['src/database/**/*.ts'],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: testFiles,
    rules: {
      'boundaries/dependencies': 'off',
      'max-lines': 'off',
    },
  },
]);
