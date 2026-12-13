import { existsSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';

const featuresRoots = [
  join(import.meta.dirname, '..', 'src', 'features'),
  join(import.meta.dirname, '..', 'admin', 'src', 'features'),
];
const allowedFolders = new Set([
  'interfaces',
  'schemas',
  'services',
  'hooks',
  'components',
  'pages',
  'i18n',
  'navigation',
  'domain',
]);
const suffixByFolder: Record<string, RegExp> = {
  interfaces: /\.interface\.ts$/,
  schemas: /\.schema\.ts$/,
  services: /\.(service|queries)\.ts$|^install-[a-z-]+\.ts$/,
  hooks: /^use-[a-z0-9-]+\.ts$|-provider\.tsx$/,
  pages: /\.tsx$/,
  components: /\.tsx?$/,
};

const violations: string[] = [];

for (const featuresRoot of featuresRoots) {
  if (!existsSync(featuresRoot)) continue;
  for (const feature of readdirSync(featuresRoot)) {
    const featureDir = join(featuresRoot, feature);
    if (!statSync(featureDir).isDirectory()) continue;
    if (!existsSync(join(featureDir, 'index.ts'))) violations.push(`${feature}: falta index.ts`);
    if (!existsSync(join(featureDir, 'i18n', 'pt-br.ts'))) {
      violations.push(`${feature}: falta i18n/pt-br.ts`);
    }
    for (const entry of readdirSync(featureDir)) {
      const entryPath = join(featureDir, entry);
      if (!statSync(entryPath).isDirectory()) {
        if (entry !== 'index.ts') violations.push(`${feature}/${entry}: arquivo solto na feature`);
        continue;
      }
      if (!allowedFolders.has(entry)) {
        violations.push(`${feature}/${entry}: pasta fora da receita`);
        continue;
      }
      const pattern = suffixByFolder[entry];
      if (!pattern) continue;
      for (const file of readdirSync(entryPath)) {
        if (!pattern.test(file))
          violations.push(`${feature}/${entry}/${file}: nome fora do padrão`);
      }
    }
  }
}

if (violations.length > 0) {
  console.error('Estrutura de feature fora do padrão:');
  for (const violation of violations) console.error(`  ${violation}`);
  process.exit(1);
}

console.log('Estrutura das features ok.');
