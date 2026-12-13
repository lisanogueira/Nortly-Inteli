import { defineConfig } from 'eslint/config';
import type { ElementDescriptor } from 'eslint-plugin-boundaries';
import { createTypeScriptImportResolver } from 'eslint-import-resolver-typescript';
import globals from 'globals';
import webConfig from '../eslint.config';
const root = 'admin/src';
const elements: ElementDescriptor[] = [
  { type: 'app', pattern: `${root}/app` },
  { type: 'routes', pattern: `${root}/routes` },
  ...['pages', 'hooks', 'components', 'services', 'schemas', 'interfaces', 'i18n'].map(
    (folder) => ({
      type: `feature-${folder}`,
      pattern: `${root}/features/*/${folder}`,
      capture: ['feature'],
    }),
  ),
  {
    type: 'feature-model',
    pattern: `${root}/features/*/{navigation,domain}`,
    capture: ['feature'],
  },
  { type: 'feature', pattern: `${root}/features/*`, capture: ['feature'] },
  { type: 'shared', pattern: 'src/shared' },
  { type: 'shared', pattern: `${root}/shared` },
  { type: 'mocks', pattern: `${root}/mocks` },
];
function mapped(pattern: string) {
  return pattern.replace(/^src\//, 'admin/src/');
}
const configs = webConfig.map((config) => ({
  ...config,
  ...(config.files
    ? {
        files: config.files.map((pattern) =>
          typeof pattern === 'string' ? mapped(pattern) : pattern.map(mapped),
        ),
      }
    : {}),
  ...(config.ignores
    ? { ignores: config.ignores.filter((pattern) => pattern !== 'admin/**').map(mapped) }
    : {}),
  settings: {
    ...config.settings,
    'boundaries/include': ['admin/src/**/*.{ts,tsx}', 'src/shared/**/*.{ts,tsx}'],
    'boundaries/elements': elements,
    'boundaries/files': [{ category: 'feature-index', pattern: 'admin/src/features/*/index.ts' }],
    'import-x/resolver-next': [
      createTypeScriptImportResolver({ project: './admin/tsconfig.json' }),
    ],
  },
}));
export default defineConfig([
  ...configs,
  {
    files: ['admin/src/**/*.{ts,tsx}'],
    rules: {
      'check-file/filename-naming-convention': [
        'error',
        { 'admin/src/!(routes)/**/*.{ts,tsx}': 'KEBAB_CASE' },
        { ignoreMiddleExtensions: true },
      ],
      'check-file/folder-naming-convention': ['error', { 'admin/src/!(routes)/**/': 'KEBAB_CASE' }],
    },
  },
  { files: ['admin/src/shared/lib/http.ts'], rules: { 'no-restricted-imports': 'off' } },
  { files: ['admin/*.config.ts'], languageOptions: { globals: globals.node } },
  { ignores: ['admin/src/app/route-tree.gen.ts'] },
]);
