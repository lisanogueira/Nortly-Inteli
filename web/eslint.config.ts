import js from '@eslint/js';
import { defineConfig, globalIgnores } from 'eslint/config';
import type { ElementDescriptor } from 'eslint-plugin-boundaries';
import { createConfig } from 'eslint-plugin-boundaries/config';
import betterTailwindcss from 'eslint-plugin-better-tailwindcss';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import checkFile from 'eslint-plugin-check-file';
import i18next from 'eslint-plugin-i18next';
import importX from 'eslint-plugin-import-x';
import jsxA11y from 'eslint-plugin-jsx-a11y-x';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import youMightNotNeedAnEffect from 'eslint-plugin-react-you-might-not-need-an-effect';
import globals from 'globals';
import tseslint from 'typescript-eslint';
import { noComments } from './eslint-rules/no-comments.ts';

const restricted = {
  axios: { name: 'axios', message: 'HTTP só em services/ via @/shared/lib/http.' },
  reactQuery: {
    name: '@tanstack/react-query',
    message: 'Dados do servidor só em hooks/ (camada lógica).',
  },
  effects: {
    name: 'react',
    importNames: ['useEffect', 'useLayoutEffect'],
    message: 'Sem efeitos na camada visual. A lógica fica no custom hook.',
  },
  http: {
    name: '@/shared/lib/http',
    importNames: ['http'],
    message: 'HTTP só em services/ via @/shared/lib/http.',
  },
};

const httpPattern = {
  group: ['**/lib/http', './http'],
  importNames: ['http'],
  message: 'HTTP só em services/ via @/shared/lib/http.',
};

const servicesPattern = {
  group: ['**/services', '**/services/*'],
  message: 'Services só são usados pelos hooks.',
};

const sameFeature = '{{ from.element.captured.feature }}';

function featureElement(type: string, folder: string): ElementDescriptor {
  return { type, pattern: `src/features/*/${folder}`, capture: ['feature'] };
}

function sameFeatureTypes(...types: string[]) {
  return types.map((type) => ({ element: { type, captured: { feature: sameFeature } } }));
}

const otherFeatureIndex = { element: { type: 'feature' }, file: { categories: 'feature-index' } };
const sharedLayer = { element: { type: 'shared' } };

export default defineConfig([
  globalIgnores([
    'dist',
    'dist-admin',
    'admin/**',
    'design-source',
    'design-diff',
    'public',
    'src/app/route-tree.gen.ts',
  ]),
  {
    files: ['**/*.{ts,tsx}'],
    extends: [
      js.configs.recommended,
      tseslint.configs.strictTypeChecked,
      tseslint.configs.stylisticTypeChecked,
    ],
    languageOptions: {
      parserOptions: { projectService: true, tsconfigRootDir: import.meta.dirname },
    },
    plugins: { local: { rules: { 'no-comments': noComments } } },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      '@typescript-eslint/consistent-type-definitions': ['error', 'interface'],
      '@typescript-eslint/switch-exhaustiveness-check': 'error',
      '@typescript-eslint/no-import-type-side-effects': 'error',
      '@typescript-eslint/restrict-template-expressions': ['error', { allowNumber: true }],
      'local/no-comments': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    extends: [
      reactHooks.configs.flat['recommended-latest'],
      reactRefresh.configs.vite,
      youMightNotNeedAnEffect.configs.recommended,
    ],
    languageOptions: { globals: globals.browser },
    plugins: { 'check-file': checkFile },
    rules: {
      'max-lines': ['error', { max: 250, skipBlankLines: true, skipComments: true }],
      'no-restricted-imports': [
        'error',
        { paths: [restricted.axios, restricted.http], patterns: [httpPattern] },
      ],
      'no-restricted-globals': [
        'error',
        { name: 'fetch', message: 'HTTP só em services/ via @/shared/lib/http.' },
      ],
      'check-file/filename-naming-convention': [
        'error',
        { 'src/!(routes)/**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', { 'src/!(routes)/**/': 'KEBAB_CASE' }],
    },
  },
  createConfig({
    files: ['src/**/*.{ts,tsx}'],
    settings: {
      'boundaries/include': ['src/**/*.{ts,tsx}'],
      'boundaries/elements': [
        { type: 'app', pattern: 'src/app' },
        { type: 'routes', pattern: 'src/routes' },
        featureElement('feature-pages', 'pages'),
        featureElement('feature-hooks', 'hooks'),
        featureElement('feature-components', 'components'),
        featureElement('feature-services', 'services'),
        featureElement('feature-schemas', 'schemas'),
        featureElement('feature-interfaces', 'interfaces'),
        featureElement('feature-i18n', 'i18n'),
        featureElement('feature-model', '{navigation,domain}'),
        { type: 'feature', pattern: 'src/features/*', capture: ['feature'] },
        { type: 'shared', pattern: 'src/shared' },
      ],
      'boundaries/files': [{ category: 'feature-index', pattern: 'src/features/*/index.ts' }],
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        {
          default: 'disallow',
          policies: [
            { from: { element: { type: 'app' } }, allow: { to: [{ element: { type: '*' } }] } },
            {
              from: { element: { type: 'routes' } },
              allow: { to: [{ element: { type: 'app' } }, otherFeatureIndex, sharedLayer] },
            },
            {
              from: { element: { type: 'feature' } },
              allow: {
                to: sameFeatureTypes(
                  'feature-pages',
                  'feature-hooks',
                  'feature-components',
                  'feature-services',
                  'feature-schemas',
                  'feature-interfaces',
                  'feature-i18n',
                  'feature-model',
                ),
              },
            },
            {
              from: { element: { type: 'feature-pages' } },
              allow: {
                to: [
                  ...sameFeatureTypes(
                    'feature-hooks',
                    'feature-components',
                    'feature-interfaces',
                    'feature-model',
                  ),
                  otherFeatureIndex,
                  sharedLayer,
                ],
              },
            },
            {
              from: { element: { type: 'feature-hooks' } },
              allow: {
                to: [
                  ...sameFeatureTypes(
                    'feature-hooks',
                    'feature-services',
                    'feature-schemas',
                    'feature-interfaces',
                    'feature-model',
                  ),
                  otherFeatureIndex,
                  sharedLayer,
                ],
              },
            },
            {
              from: { element: { type: 'feature-components' } },
              allow: {
                to: [
                  ...sameFeatureTypes('feature-components', 'feature-interfaces', 'feature-model'),
                  otherFeatureIndex,
                  sharedLayer,
                ],
              },
            },
            {
              from: { element: { type: 'feature-services' } },
              allow: {
                to: [
                  ...sameFeatureTypes('feature-services', 'feature-schemas', 'feature-interfaces'),
                  sharedLayer,
                ],
              },
            },
            {
              from: { element: { type: 'feature-schemas' } },
              allow: {
                to: [...sameFeatureTypes('feature-schemas', 'feature-interfaces'), sharedLayer],
              },
            },
            {
              from: { element: { type: 'feature-interfaces' } },
              allow: {
                to: [...sameFeatureTypes('feature-interfaces'), otherFeatureIndex, sharedLayer],
              },
            },
            { from: { element: { type: 'feature-i18n' } }, allow: { to: [sharedLayer] } },
            {
              from: { element: { type: 'feature-model' } },
              allow: {
                to: [
                  ...sameFeatureTypes('feature-model', 'feature-interfaces', 'feature-i18n'),
                  sharedLayer,
                ],
              },
            },
            { from: { element: { type: 'shared' } }, allow: { to: [sharedLayer] } },
          ],
        },
      ],
    },
  }),
  {
    files: ['src/**/*.{ts,tsx}'],
    plugins: { 'import-x': importX },
    settings: {
      'import-x/extensions': ['.ts', '.tsx'],
      'import-x/resolver-next': [
        createTypeScriptImportResolver({ project: './tsconfig.app.json' }),
      ],
    },
    rules: { 'import-x/no-cycle': 'error' },
  },
  {
    files: ['src/features/*/components/**/*.{ts,tsx}', 'src/features/*/pages/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [restricted.axios, restricted.http, restricted.reactQuery, restricted.effects],
          patterns: [servicesPattern, httpPattern],
        },
      ],
    },
  },
  {
    files: ['src/shared/ui/**/*.{ts,tsx}'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          paths: [restricted.axios, restricted.http, restricted.reactQuery],
          patterns: [httpPattern],
        },
      ],
    },
  },
  {
    files: [
      'src/features/*/services/**/*.ts',
      'src/shared/lib/http.ts',
      'src/shared/lib/api-error.ts',
    ],
    rules: { 'no-restricted-imports': 'off' },
  },
  {
    files: ['src/features/**/*.tsx', 'src/shared/layout/**/*.tsx'],
    plugins: { i18next },
    rules: { 'i18next/no-literal-string': ['error', { mode: 'jsx-only' }] },
  },
  {
    files: ['src/**/*.tsx'],
    extends: [jsxA11y.configs.recommended],
    plugins: { 'better-tailwindcss': betterTailwindcss },
    settings: { 'better-tailwindcss': { entryPoint: 'src/app/styles.css' } },
    rules: {
      'better-tailwindcss/no-unknown-classes': 'error',
      'better-tailwindcss/no-conflicting-classes': 'error',
      'better-tailwindcss/no-duplicate-classes': 'error',
    },
  },
  {
    files: ['src/**/*.{ts,tsx}'],
    ignores: ['src/shared/lib/format.ts'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: "CallExpression[callee.property.name='toLocaleString']",
          message: 'Formate com @/shared/lib/format.',
        },
        {
          selector: "NewExpression[callee.object.name='Intl']",
          message: 'Formate com @/shared/lib/format.',
        },
      ],
    },
  },
  {
    files: ['src/routes/**/*.tsx'],
    rules: {
      'react-refresh/only-export-components': 'off',
      '@typescript-eslint/only-throw-error': 'off',
    },
  },
  {
    files: ['scripts/**/*.ts', '*.config.ts', 'eslint-rules/**/*.ts'],
    languageOptions: { globals: globals.node },
  },
]);
