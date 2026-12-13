import { join } from 'node:path';
import { findStructureViolations } from './structure-rules';

const srcRoot = join(__dirname, '..', 'src');
const violations = findStructureViolations(srcRoot);

if (violations.length > 0) {
  console.error('Estrutura de módulo fora do padrão:');
  for (const violation of violations) console.error(`  ${violation.file}: ${violation.message}`);
  process.exit(1);
}

console.log('Estrutura dos módulos ok.');
